'use strict';

// ==========================================================
// ENTITIES.JS - TRẠNG THÁI THẾ GIỚI, FIGHTER & DRAGON CLASS (v13)
// ==========================================================
let fighters = [];
let projectiles = [];
let beams = [];
let lightnings = [];
let blackholes = [];
let tornadoes = [];
let hazards = [];
let spikes = [];
let floorCracks = [];
let gunBarrages = [];
let droppedWeapons = [];
let flyingArmor = [];
let armorShards = [];
let particles = [];
let rings = [];
let afterimages = [];
let floatingTexts = [];
let decals = [];
let nets = [];
let hooks = [];
let vines = [];
let flytraps = [];
let kingCannons = [];
let stonePillars = [];
let miniSoldiers = [];
let healBeams = [];
let domains = [];
let musicNotes = [];
let snakes = [];
let drawnWalls = [];
let darkSpheres = [];
let spiderWebs = [];
let spiderThreads = [];
let cocoons = [];
let dragons = [];
let dragonBreaths = [];
let nextDragonId = 1;
let bloodFists = [];
let bloodFeet = [];
let bloodNeedles = [];
let bloodRainNeedles = [];

let portals = [];
let ironMaidens = [];
let excaliburs = [];
let portalSevers = [];
let guillotines = [];
let abyssMaws = [];

let truck = null;
let matchElapsed = 0;
let musicBoxTimer = 0;
let musicBoxOwner = null;
let camQueue = [];
let nukeBomb = null;
let focusCam = null;
let hitstop = 0;
let shake = 0;
let flashAlpha = 0;
let simTime = 0;
let koTimer = 0;
let winnerText = '';
let winnerColor = '#fff';
let dropSpawnTimer = 7;
let timeStopOwner = null;
let timeStopTimer = 0;
let camX = W / 2;
let camY = H / 2;
let camZoom = 1;

const worldFlags = { evilCount: 0, bleedCount: 0 };
function refreshWorldFlags() {
  let ev = 0, bl = 0;
  for (let i = 0; i < fighters.length; i++) {
    const f = fighters[i];
    if (f.dead) continue;
    if (f.evilActive) ev++;
    if (f.bleedTimer > 0) bl++;
  }
  worldFlags.evilCount = ev;
  worldFlags.bleedCount = bl;
}

const _particlePool = [];
function allocParticle() {
  const p = _particlePool.pop() || {};
  p.spark = false;
  return p;
}
function freeParticle(p) { if (_particlePool.length < 400) _particlePool.push(p); }

const _ftPool = [];
function allocFT() { return _ftPool.pop() || {}; }
function freeFT(ft) { if (_ftPool.length < 80) _ftPool.push(ft); }

const _afterimagePool = [];
function allocAfterimage() { return _afterimagePool.pop() || { pts: [] }; }
function freeAfterimage(a) { if (_afterimagePool.length < 40) _afterimagePool.push(a); }

function spawnPopup() {}

function spawnTauntPopup(x, y, text, color = '#fde047', size = 15) {
  if (floatingTexts.length > 28) return;
  const ft = allocFT();
  ft.x = x + rand(-18, 18); ft.y = y - 10;
  ft.vx = rand(-1.5, 1.5); ft.vy = rand(-2.5, -1.6);
  ft.text = text; ft.color = color; ft.size = size;
  ft.life = 1.25; ft.isPopup = true;
  floatingTexts.push(ft);
}

function spawnDmg(x, y, val, color = '#f8fafc', crit = false) {
  if (!showDamage || floatingTexts.length > 28) return;
  const ft = allocFT();
  ft.x = x + rand(-12, 12); ft.y = y - 10; ft.vx = rand(-1, 1); ft.vy = crit ? -2.7 : -1.9;
  ft.text = crit ? `${Math.round(val)}!` : String(Math.max(1, Math.round(val)));
  ft.color = crit ? '#fde047' : color; ft.size = crit ? 18 : 13; ft.life = 1; ft.isPopup = false;
  floatingTexts.push(ft);
}

function spawnParts(x, y, color, n, sp = 7, life = 24, sz = 3.5) {
  const cap = ModeManager.getParticleCap() ?? (gfxLevel === 0 ? 40 : (gfxLevel === 1 ? 90 : (gfxLevel === 3 ? 280 : 190)));
  for (let i = 0; i < n && particles.length < cap; i++) {
    const a = Math.random() * 6.283, v = rand(0.3, 1) * sp;
    const p = allocParticle();
    p.x = x; p.y = y; p.vx = Math.cos(a) * v; p.vy = Math.sin(a) * v - rand(0, 1.2);
    p.life = rand(0.6, 1.1) * life; p.maxLife = life; p.color = color;
    p.size = rand(0.5, 1.25) * sz; p.drag = rand(0.88, 0.96); p.grav = isGravityRoom ? 0.01 : 0.14;
    particles.push(p);
  }
}

function spawnSparks(x, y, nx, ny, color, n = 10, sp = 10) {
  const cap = ModeManager.getParticleCap() ?? (gfxLevel === 0 ? 40 : (gfxLevel === 1 ? 90 : (gfxLevel === 3 ? 280 : 190)));
  const ba = Math.atan2(ny, nx);
  for (let i = 0; i < n && particles.length < cap; i++) {
    const a = ba + rand(-0.9, 0.9), v = rand(0.35, 1.15) * sp;
    const p = allocParticle();
    p.x = x; p.y = y; p.vx = Math.cos(a) * v; p.vy = Math.sin(a) * v;
    p.life = rand(12, 24); p.maxLife = 24; p.color = color; p.size = rand(2, 4);
    p.drag = 0.91; p.grav = isGravityRoom ? 0.01 : 0.18; p.spark = true;
    particles.push(p);
  }
}

function spawnRing(x, y, color, maxR = 48, lw = 4) {
  if (gfxLevel === 0 && rings.length > 8) return;
  rings.push({ x, y, r: 6, maxR, color, lineW: lw, life: 1 });
}

function spawnArmorShards(x, y, color, n = 6) {
  for (let i = 0; i < n; i++) {
    armorShards.push({ x, y, vx: rand(-8, 8), vy: rand(-10, -2), rot: rand(0, 6), vr: rand(-0.35, 0.35), w: rand(6, 13), h: rand(5, 10), color, life: 1.1 });
  }
}

function addDecal(x, y, kind, r = 14) {
  if (isGravityRoom) return;
  const dCap = gfxLevel === 0 ? 0 : (gfxLevel === 1 ? 10 : (gfxLevel === 3 ? 50 : 36));
  if (dCap <= 0) return;
  while (decals.length >= dCap) decals.shift();
  const sy = getSurf(x, y);
  if (sy > H) return;
  const drops = kind === 'blood' ? Array.from({ length: 4 }, () => ({ ox: rand(-r, r), oy: rand(-2, 3), rx: rand(2, r * 0.45), ry: rand(1, r * 0.18) })) : null;
  const branches = kind === 'crack' ? Array.from({ length: 4 }, (_, i) => ({ a: (i / 4) * Math.PI + rand(-0.3, 0.3), l: rand(r * 0.55, r * 1.15), m: rand(-0.35, 0.35) })) : null;
  decals.push({ x: clamp(x, WALL_L + 8, WALL_R - 8), y: kind === 'blood' ? sy - 1 : y, kind, r: rand(0.8, 1.25) * r, drops, branches });
}

function queueCam(fc) {
  if (!focusCam) focusCam = fc;
  else camQueue.push(fc);
}

function isInsideDomain() {
  return domains.length ? domains[0] : null;
}

function isGodLike(f) {
  return !!(f && (f.godActive || f.trueGodActive || f.evilActive || f.bloodGodActive || f.portalGodActive || Registry.isGodActive(f)));
}

function setGlow(c, color, blur) {
  if (lowGfx || ModeManager.shouldDisableGlow()) c.shadowBlur = 0;
  else { c.shadowColor = color; c.shadowBlur = blur; }
}

class Fighter {
  constructor(id, cfg, x, y, facing) {
    this.id = id;
    this.cfg = cfg;
    this.pluginData = {};
    this.name = cfg.name;
    const col = COLORS[cfg.colorIdx];
    this.color = col.main;
    this.accent = col.acc;
    this.style = cfg.style || 'free';
    this.personality = cfg.personality || 'balanced';
    this.baseStats = { ...cfg.stats };
    this.skills = new Set(cfg.skills);
    this.weaponId = cfg.weapon;

    this.initParts();
    this.initArmor(cfg);
    this.hp = Math.max(0, Math.round(this.totalHp()));
    this.displayHp = this.hp;
    this.mp = this.baseStats.mp;
    this.posture = 100;
    this.dead = false;
    this.voidDead = false;
    this.statMult = 1;

    // v13: MVP Stats
    this.matchStats = {
      dmgDealt: 0,
      dmgTaken: 0,
      kills: 0,
      crits: 0,
      dodges: 0,
      armorBreaks: 0,
      limbsBroken: 0,
    };

    // v13: Nghịch Thiên
    this.defyCd = 0;
    this.defyParryTimer = 0;
    this.defyDashTarget = null;
    this.defyDashTimer = 0;
    this.defyStacks = 0;
    this.weakPointReady = false;

    // v13: Choáng tuyệt đối & Ác Thần Quái Vật Vực Thẳm
    this.absoluteStunTimer = 0;
    this.evilThreatTimer = 0;
    this.evilAbyssCd = 15.0;

    // v13: Thánh Cung ngắm bắn
    this.divineBowAimTimer = 0;
    this.divineBowAimTarget = null;

    // Corpse states
    this.eatenParts = {};
    this.corpseEaten = false;
    this.corpseDrained = false;
    this.eatTarget = null;
    this.eatTick = 0;

    // Core skill states
    this.pixelTimer = 0;
    this.pixelHp = 0;
    this.pixelMax = Math.max(10, this.totalMaxHp());
    this.netUsed = false;
    this.netTimer = 0;
    this.vineTimer = 0;
    this.trappedBy = null;
    this.chargeTimer = 0;
    this.chargeMax = 3.0;
    this.unyieldingActive = false;
    this.unyieldingTimer = 0;
    this.unyieldingUsed = false;

    // Thần Nhập Xác (godForm)
    this.godWaiting = false;
    this.godWaitTimer = 0;
    this.godActive = false;
    this.godTimer = 0;
    this.godUsed = false;
    this.godBuffMult = 1;
    this.godStrikeCd = 0;
    this.godRainCd = 0;
    this.godWaveCd = 0;
	this.godCycleTimer = 0;
	this.godInvulnPhase = true;

    // v13: Chân Thần (trueGod)
    this.trueGodWaiting = false;
    this.trueGodWaitTimer = 0;
    this.trueGodActive = false;
    this.trueGodUsed = false;
    this.trueGodCycleTimer = 0;
    this.trueGodInvulnPhase = true;
    this.trueGodJudgmentCd = 12.0;
    this.trueGodRainCd = 1.8;
    this.trueGodStrikeCd = 1.1;
    this.trueGodHoverTarget = { x, y: CEIL + 150 };

    // Evil God
    this.evilWaiting = false;
    this.evilWaitTimer = 0;
    this.evilActive = false;
    this.evilUsed = false;
    this.evilTentacleCd = 1.2;
    this.evilGrabs = [];
    this.evilBlockTimer = 0;
    this.evilBlockPos = { x, y: y - 20 };
    this.evilLiftTimer = 0;
    this.evilLiftCd = 3.2;
    this.evilLiftTargetY = FLOOR - 140;
    this.evilDodgeCd = 0;
    this.evilAnchors = Array.from({ length: 6 }, (_, i) => ({ x, y, k: i }));

    // Blood God
    this.bloodGodWaiting = false;
    this.bloodGodWaitTimer = 0;
    this.bloodGodActive = false;
    this.bloodGodUsed = false;
    this.bloodGodSiphonTimer = 0;
    this.bloodGodLocked = false;
    this.bloodGodBuffActive = false;
    this.blackBlood = 0;
    this.maxBlackBlood = 0;
    this.bloodSiphonedFighters = new Set();
    this.bloodSiphonedDragons = new Set();
    this.bloodSpearActive = false;
    this.bloodSkillCd = 0.6;
    this.bloodSiphonTick = 0;
    this.bloodNeedleCd = 6.0;
    this.bloodNeedleChargeTimer = 0;
    this.bloodNeedleMode = 1;
    this.bloodNeedleTarget = null;
    this.bloodPins = {};

    // Hư Không Thần (Portal God)
    this.portalGodWaiting = false;
    this.portalGodWaitTimer = 0;
    this.portalGodActive = false;
    this.portalGodUsed = false;
    this.portalReverseCd = 0;
    this.portalActiveTimer = 0;
    this.portalShieldAngle = 0;
    this.portalPos = { x, y };
    this.portalReleaseCd = 0;
    this.portalSeverCd = 20.0;
    this.portalHoverTarget = { x, y: clamp(y - 120, CEIL + 120, FLOOR - 180) };

    // Thánh Khí & trạng thái mới
    this.divineBowShield = false;
    this.divineShieldActive = (this.weaponId === 'divineShield');
    this.divineShieldRegen = 0;
    this.ironMaidenCd = 6.0;
    this.divineSpearCd = 4.0;
    this.excaliburCd = 6.0;
    this.inIronMaiden = null;
    this.pinnedWallTimer = 0;
    this.pinnedWallX = x;
    this.pinnedWallY = y;
    this.pinnedWallDir = 1;
    this.sleepPenaltyTimer = 0;
    this.auraFearTimer = 0;
    this.auraSelfDebuffTimer = 0;

    // Jetpack & Stun Baton
    this.jetpackBlown = false;
    this.isJetpackFlying = false;
    this.stunBatonImmune = 0;

    // Evolutions & specials
    this.demonKingActive = false;
    this.demonKingUsed = false;
    this.dkPhase = 'hover';
    this.dkTimer = 0;
    this.dkWaveCd = 2.0;
    this.isekaiUsed = false;
    this.isekaiActive = false;
    this.isekaiPending = false;
    this.lifeBtnUsed = false;
    this.plantRegenTimer = 0;
    this.plantRegenTick = 0;
    this.plantCd = 2.5;
    this.domainTriggered = false;
    this.aliveTime = 0;
    this.kingCannonCd = 3.2;
    this.kingArmyCd = 7.5;
    this.kingPillarCd = 0;
    this.bounceCd = 0;

    // Werewolf / Man-Spider / Assassin / Dragon
    this.werewolfActive = false;
    this.werewolfUsed = false;
    this.bleedTimer = 0;
    this.bleedTick = 0;
    this.bleedOwner = null;
    this.wolfMaulTarget = null;
    this.wolfMaulTimer = 0;
    this.wolfMaulTick = 0;

    this.spiderCeilMode = false;
    this.spiderCeilDir = Math.random() < 0.5 ? 1 : -1;
    this.spiderCeilTimer = 0;
    this.spiderWebCd = 2.4;
    this.spiderThreadCd = 3.2;
    this.webSnaredTimer = 0;
    this.webSnaredBy = null;
    this.webSnareX = x;
    this.webSnareY = CEIL + 54;
    this.webStruggleTick = 0;
    this.inCocoon = null;

    this.assassinStealth = false;
    this.assassinBackstabUsed = false;
    this.assassinBackstabReady = false;

    this.dragonCalled = false;
    this.ridingDragon = null;

    // Buffs & debuffs
    this.animeUsed = false;
    this.animeActive = false;
    this.animeElapsed = 0;
    this.demonUsed = false;
    this.demonActive = false;
    this.geniusTimer = 0;
    this.geniusBonus = 0;
    this.obeseActive = this.skills.has('obese');
    this.chairBuffMult = 1;
    this.timeSinceHit = 0;
    this.chairUsed = false;
    this.auraFarmTimer = 0;
    this.auraX = x;
    this.auraWalkToWall = false;
    this.auraWallSide = 0;
    this.auraBrokenTimer = 0;
    this.auraDebuffTimer = 0;
    this.healCd = 0;
    this.weaponUpgraded = false;
    this.giantTimer = 0;
    this.shrinkTimer = 0;
    this.giantLimbType = null;
    this.giantLimbTimer = 0;
    this.invulnTimer = 0;
    this.freezeTimer = 0;
    this.tiltTimer = 0;
    this.spitBlindTimer = 0;
    this.shieldTimer = 0;
    this.shockTimer = 0;
    this.burnTimer = 0;
    this.burnTick = 0;
    this.burnOwner = null;
    this.cryTimer = 0;
    this.sleepTimer = 0;
    this.confuseTimer = 0;
    this.nukeUsed = false;
    this.lavaCd = 0;
    this.slipTimer = 0;
    this.wallBreakStep = 0;
    this.wallBreakTarget = null;
    this.wallBreakTimer = 0;
    this.repulsorCd = 1.0;
    this.isHovering = false;
    this.shadowTimer = 0;
    this.shadowPinTarget = null;
    this.shadowPinTimer = 0;
    this.shadowSlashTimer = 0;
    this.arrogantPauseCd = 2.5;
    this.arrogantPauseTimer = 0;

    // Grapples
    this.tkTarget = null;
    this.tkTimer = 0;
    this.tkPhase = 0;
    this.beingTkBy = null;
    this.biteTarget = null;
    this.biteTimer = 0;
    this.biteTick = 0;
    this.grabTarget = null;
    this.grabTimer = 0;
    this.suplexTarget = null;
    this.suplexTimer = 0;
    this.suplexArm = 'rArm';
    this.swingTarget = null;
    this.swingTimer = 0;
    this.collarTarget = null;
    this.collarTimer = 0;
    this.collarTick = 0;
    this.mountTarget = null;
    this.mountTimer = 0;
    this.mountTick = 0;
    this.lockTarget = null;
    this.lockTimer = 0;
    this.lockPart = 'rArm';
    this.lockTick = 0;
    this.pendingTimeVel = { x: 0, y: 0 };

    this.facing = facing;
    this.facingFlipCd = 0;
    this.scale = this.calcScale();
    this.initBody(x, y);

    this.state = 'RUN';
    this.stateTimer = 0;
    this.defenseReactionCd = 0;
    this.aiEvasiveCd = 0;
    this.vaultCd = 0;
    this.slideCd = 0;
    this.landSquatTimer = 0;
    this.getupTimer = 0;
    this._groundedLastStep = false;
    this._wasStunned = false;
    this.commitMode = 'RUSH';
    this.commitTimer = 1.4;
    this.attackType = 'jab';
    this.attackDur = 0.35;
    this.attackHit = false;
    this.attackAimOff = 0;
    this.comboCount = 0;
    this.stun = 0;
    this.guardActiveTime = 0;
    this.cooldown = rand(0.12, 0.25);
    this.jumpCooldown = 0;
    this.weaponCd = 0;
    this.throwCd = 0;
    this.burstLeft = 0;
    this.burstTimer = 0;
    this.skillCooldowns = {};
    this.wallSide = 0;
    this.wallSplatCd = 0;
    this.techRollCd = 0;
    this.hurtFlash = 0;
    this.blockFlash = 0;
    this.phase = Math.random() * 6.28;
    this.targetId = -1;
    this.lastAttackerId = -1;
    this.targetSwitchTimer = rand(2.5, 5);
    this.dodgeDir = 1;
    this.afterimageTick = 0;
    this.beamCharge = 0;
    this.shoelaceTriggered = false;
    this.hazardCd = 0;
    this.stuckTimer = 0;
    this.lastX = x;
    this.lastY = y;
    this.hasMpSkills = [...this.skills].some(id => SMAP[id] && (SMAP[id].mp > 0 || id === 'heal'));
	this.wetTimer = 0;

    Registry.runInitFighter(this);
  }

  initParts() {
    const pMult = this.personality === 'sly' ? 0.92 : 1.0;
    const m = Math.max(6, Math.round(this.baseStats.maxHp * pMult));
    this.parts = {};
    const ratios = { head: 0.14, lArm: 0.11, rArm: 0.11, lLeg: 0.16, rLeg: 0.16 };
    let assigned = 0;
    for (const [k, r] of Object.entries(ratios)) {
      const mx = Math.max(1, Math.round(m * r));
      this.parts[k] = {
        hp: mx, max: mx, broken: false, shrunk: false, c50: false, c75: false,
        paralyze: 0, accPen: 0, spdPen: 0, atkSpdPen: 0, dmgPen: 0, defPen: 0, jumpPen: 0,
      };
      assigned += mx;
    }
    const torsoVal = Math.max(1, m - assigned);
    if (m - assigned < 1) {
      for (const k of ['lLeg', 'rLeg', 'head', 'lArm', 'rArm']) {
        if (this.parts[k].max > 1) { this.parts[k].max--; this.parts[k].hp--; break; }
      }
    }
    this.parts.torso = {
      hp: torsoVal, max: torsoVal, broken: false, shrunk: false, c50: false, c75: false,
      paralyze: 0, accPen: 0, spdPen: 0, atkSpdPen: 0, dmgPen: 0, defPen: 0, jumpPen: 0,
    };
  }

  initArmor(cfg) {
    this.armor = {};
    const forbid = this.skills.has('plantMan');
    for (const pk of PART_KEYS) {
      const id = forbid ? 'none' : ((cfg.armors && cfg.armors[pk]) || 'none');
      const def = AMAP[id] || AMAP.none;
      this.armor[pk] = { id, dur: def.dur, maxDur: def.dur, assembled: id !== 'ironman', crits: 0, timer: id === 'timeBombArmor' ? rand(5, 13) : 0 };
    }
    this.isFullIronMan = !forbid && PART_KEYS.every(pk => this.armor[pk].id === 'ironman');
    if (!this.isFullIronMan) for (const pk of PART_KEYS) this.armor[pk].assembled = true;
  }

  hasCloak() { return this.pixelTimer <= 0 && this.armor.torso.id === 'cloak' && this.armor.torso.dur > 0; }
  isInvisible() { return this.hasCloak() || this.assassinStealth; }
  hasMech(pk) { return this.pixelTimer <= 0 && this.armor[pk].id === 'ironman' && this.armor[pk].dur > 0 && this.armor[pk].assembled; }
  hasJetpack() { return !this.jetpackBlown && this.pixelTimer <= 0 && this.armor.torso.id === 'jetpack' && this.armor.torso.dur > 0 && this.armor.torso.assembled; }
  isSpring() { return this.pixelTimer <= 0 && PART_KEYS.some(pk => this.armor[pk].id === 'spring' && this.armor[pk].dur > 0 && this.armor[pk].assembled); }
  canUse(pk) { return !this.parts[pk].broken || this.hasMech(pk) || this.pixelTimer > 0 || this.demonKingActive || this.bloodGodActive; }
  ironManCount() { return PART_KEYS.filter(pk => this.hasMech(pk)).length; }

  isBelowRatio(ratio) {
    const hRatio = this.parts.head.hp / Math.max(1, this.parts.head.max);
    const tRatio = this.parts.torso.hp / Math.max(1, this.parts.torso.max);
    const aRatio = this.hp / Math.max(1, this.totalMaxHp());
    return hRatio < ratio || tRatio < ratio || aRatio < ratio;
  }

  armorMods() {
    if (this.pixelTimer > 0) return { spdPen: 0, atkSpdPen: 0, critBonus: 0 };
    const counts = {};
    for (const pk of PART_KEYS) {
      const ar = this.armor[pk];
      if (ar.id !== 'none' && ar.dur > 0 && ar.assembled) counts[ar.id] = (counts[ar.id] || 0) + 1;
    }
    let spdPen = 0, atkSpdPen = 0, critBonus = 0;
    for (const [id, cnt] of Object.entries(counts)) {
      const a = AMAP[id];
      if (!a || !a.parts.length) continue;
      const frac = Math.min(1, cnt / a.parts.length);
      spdPen += (a.spdPen || 0) * frac;
      atkSpdPen += (a.atkSpdPen || 0) * frac;
      critBonus += (a.critBonus || 0) * frac;
    }
    return { spdPen, atkSpdPen, critBonus };
  }

  healHp(totalAmt, cureBroken = false) {
    if (totalAmt <= 0 || this.dead) return;
    if ((this.pluginData._poisonAntiHeal || 0) > 0) totalAmt *= 0.3;
    if (this.pixelTimer > 0) {
      this.pixelHp = Math.min(this.pixelMax, this.pixelHp + totalAmt);
      this.hp = Math.max(0, Math.round(this.pixelHp));
      return;
    }
    const maxTot = Math.max(1, Object.values(this.parts).reduce((a, p) => a + p.max, 0));
    for (const p of Object.values(this.parts)) {
      if (cureBroken) {
        p.broken = false; p.paralyze = 0; p.shrunk = false; p.c50 = false; p.c75 = false;
        p.accPen = 0; p.spdPen = 0; p.atkSpdPen = 0; p.dmgPen = 0; p.defPen = 0; p.jumpPen = 0;
      }
      if (!p.broken || cureBroken) p.hp = Math.min(p.max, p.hp + totalAmt * (p.max / maxTot));
    }
    this.hp = Math.max(0, Math.round(this.totalHp()));
  }

  healAllPartsFull() {
    this.pixelTimer = 0;
    this.eatenParts = {}; this.corpseEaten = false; this.corpseDrained = false;
    this.bleedTimer = 0; this.burnTimer = 0;
    this.bloodPins = {};
    for (const p of Object.values(this.parts)) {
      p.hp = p.max; p.broken = false; p.shrunk = false; p.c50 = false; p.c75 = false;
      p.paralyze = 0; p.accPen = 0; p.spdPen = 0; p.atkSpdPen = 0; p.dmgPen = 0; p.defPen = 0; p.jumpPen = 0;
    }
    this.hp = Math.max(0, Math.round(this.totalHp()));
    this.displayHp = this.hp;
  }

  totalHp() {
    if (this.unyieldingActive) return this.hp;
    if (this.pixelTimer > 0) return Math.max(0, Math.round(this.pixelHp));
    const sum = Object.values(this.parts).reduce((a, p) => a + Math.max(0, p.hp), 0);
    return sum <= 0 ? 0 : Math.max(1, Math.round(sum));
  }

  totalMaxHp() {
    const baseMax = Math.max(10, Object.values(this.parts).reduce((a, p) => a + p.max, 0));
    return this.pixelTimer > 0 ? Math.max(baseMax, this.pixelMax || baseMax) : baseMax;
  }

  calcScale() {
    let sc = this.baseStats.height / 170;
    if (this.giantTimer > 0) sc *= 2.0;
    if (this.demonKingActive || this.bloodGodActive || this.portalGodActive || this.trueGodActive) sc *= 1.38;
    if (this.werewolfActive) sc *= 1.24;
    if (this.shrinkTimer > 0) sc *= 0.38;
	sc = Registry.runCalcScale(this, sc);
    return clamp(sc, 0.32, 4.2);
  }

  stat(k) {
    let v = this.baseStats[k] * this.statMult;
	
	if (!this.werewolfActive && !isGodLike(this)) {
      if (this.style === 'drunken' && k === 'dodgeRate') v += 12;
      if (this.style === 'sumo' && k === 'kbResist') v += 24;
      if (this.style === 'sumo' && k === 'speed') v *= 0.90;
      if (this.style === 'ninjutsu' && k === 'speed') v *= 1.14;
      if (this.style === 'ninjutsu' && k === 'attackSpeed') v *= 1.10;
      if (this.style === 'baji' && k === 'damage') v *= 1.12;
      if (this.wetTimer > 0 && k === 'speed') v *= 0.50;
    }
    v = Registry.runCalcStat(this, k, v);

    if (!this.werewolfActive && !isGodLike(this)) {
      const ps = this.personality;
      if (ps === 'timid') {
        if (k === 'dodgeRate') v += 10;
        if (k === 'speed') v *= 1.08;
        if (k === 'damage') v *= 0.95;
      } else if (ps === 'strong') {
        if (k === 'damage') v *= 1.10;
        if (k === 'kbResist') v += 12;
        if (k === 'dodgeRate') v -= 8;
      } else if (ps === 'reckless') {
        if (k === 'attackSpeed') v *= 1.12;
        if (k === 'damage' && this.hp < this.totalMaxHp() * 0.5) v *= 1.18;
        if (k === 'defense') v *= 0.85;
      } else if (ps === 'cautious') {
        if (k === 'defense') v *= 1.15;
        if (k === 'speed') v *= 0.95;
      } else if (ps === 'hothead') {
        if (k === 'attackSpeed') v *= 1.16;
        if (k === 'cdr') v += 10;
        if (k === 'accuracy') v -= 10;
      } else if (ps === 'sly') {
        if (k === 'critRate') v += 10;
        if (k === 'speed') v *= 1.10;
      } else if (ps === 'tough') {
        if (k === 'kbResist') v += 25;
        if (k === 'tenacity') v += 20;
        if (k === 'speed') v *= 0.90;
      } else if (ps === 'hyper') {
        if (k === 'speed') v *= 1.15;
        if (k === 'accuracy') v -= 6;
      } else if (ps === 'arrogant') {
        if (k === 'critDamage') v += 25;
      }
    }

    if (this.weaponId === 'divineSpear') {
      if (k === 'speed' || k === 'attackSpeed') v *= 5;
      if (k === 'critRate') return 100;
    }
    if (this.skills.has('plantMan') && k === 'defense') v *= 2;
    if (this.ridingDragon && !this.ridingDragon.dead) v *= 2;

    if (this.demonKingActive) v *= 3;
    if (this.isekaiActive) v *= 4;
    if (this.godActive && k === 'damage') v *= 1.85;
    if (this.trueGodActive && ['damage', 'speed', 'attackSpeed', 'defense', 'critRate'].includes(k)) v *= 2.0;
    if (this.bloodGodActive && this.bloodGodBuffActive) v *= 1.5;
    if (this.portalGodActive) v *= 1.5;
    if (this.godBuffMult > 1 && ['damage', 'speed', 'attackSpeed', 'defense', 'critRate', 'kbResist', 'tenacity'].includes(k)) {
      v *= this.godBuffMult;
    }
    if (this.werewolfActive) {
      if (k === 'damage') v *= 1.65;
      if (k === 'speed') v *= 1.42;
      if (k === 'attackSpeed') v *= 1.55;
      if (k === 'hpRegen') v = Math.max(6, v * 2);
      if (k === 'speed' && worldFlags.bleedCount > (this.bleedTimer > 0 && !this.dead ? 1 : 0)) v *= 1.38;
    }
    if (this.assassinStealth && k === 'speed') v *= 1.55;
    if (this.shrinkTimer > 0) v *= 0.01;
    if (this.pixelTimer > 0 && k === 'damage') v *= 0.05;
    if (this.isSpring() && k === 'damage') v *= 0.32;

    if (this.skills.has('genius') && ['damage', 'speed', 'attackSpeed', 'defense', 'critRate', 'accuracy'].includes(k)) {
      v *= (1 + this.geniusBonus);
    }
    if (this.chairBuffMult > 1 && ['damage', 'speed', 'attackSpeed', 'defense', 'critRate'].includes(k)) v *= this.chairBuffMult;
    if (this.demonActive) {
      if (k === 'damage') v *= 1.45;
      if (k === 'speed') v *= 1.25;
    }
    if (this.animeActive && ['damage', 'speed', 'attackSpeed', 'defense', 'critRate', 'kbResist', 'tenacity', 'hpRegen', 'mpRegen'].includes(k)) {
      v *= (1.5 + Math.floor(this.animeElapsed / 3) * 0.05);
    }

    if (!isGodLike(this)) {
      if (this.auraDebuffTimer > 0) v *= 0.80;
      if (this.auraSelfDebuffTimer > 0) v *= 0.90;
      if (this.auraBrokenTimer > 0) v *= 0.70;
      if (worldFlags.evilCount > (this.evilActive && !this.dead ? 1 : 0)) v *= 0.90;
    }

    if (this.giantTimer > 0) {
      if (k === 'damage') v *= 1.5;
      if (k === 'kbResist') v = Math.min(98, v + 35);
      if (k === 'speed') v *= 0.88;
    }
    if (this.obeseActive) {
      if (k === 'speed') v *= 0.86;
      if (k === 'kbResist') v = Math.min(96, v + 22);
    }
    if (k === 'damage' && this.tiltTimer > 0 && !isGodLike(this)) v *= 1.36;

    const dm = isInsideDomain();
    if (dm && dm.owner === this) {
      if (k === 'speed' || k === 'attackSpeed') v /= 2;
      else v *= 5;
    }

    const P = this.parts;
    const am = this.armorMods();

    if (k === 'critRate') return clamp(v + am.critBonus, 0, 100);
    if (k === 'accuracy') {
      v -= (P.head.accPen + P.torso.accPen + (this.hasMech('lArm') ? 0 : P.lArm.accPen) + (this.hasMech('rArm') ? 0 : P.rArm.accPen));
      if (P.head.shrunk) v *= 0.5;
      if (!isGodLike(this)) {
        if (this.tiltTimer > 0) v -= 67;
        if (this.spitBlindTimer > 0) v -= 45;
        if (this.auraFearTimer > 0) v -= 60;
        if (this.auraSelfDebuffTimer > 0) v -= 10;
        if (this.sleepPenaltyTimer > 0) v -= 30;
      }
      return clamp(v, 5, 100);
    }
    if (k === 'attackSpeed') {
      const p = (this.hasMech('lArm') ? 0 : P.lArm.atkSpdPen) + (this.hasMech('rArm') ? 0 : P.rArm.atkSpdPen) + P.torso.atkSpdPen + am.atkSpdPen;
      v *= Math.max(0.22, 1 - p);
      if (P.lArm.shrunk || P.rArm.shrunk) v *= 0.75;
      if ((P.lArm.paralyze > 0 && !this.hasMech('lArm')) || (P.rArm.paralyze > 0 && !this.hasMech('rArm'))) v *= 0.65;
      return clamp(v, 0.18, this.weaponId === 'divineSpear' ? 28.0 : 12.0);
    }
    if (k === 'damage') {
      const p = (this.hasMech('lArm') ? 0 : P.lArm.dmgPen) + (this.hasMech('rArm') ? 0 : P.rArm.dmgPen) + P.torso.dmgPen;
      v *= Math.max(0.2, 1 - p);
      if (P.rArm.shrunk) v *= 0.5;
      if (!this.canUse('rArm') && !this.canUse('lArm')) v *= 0.3;
      return v;
    }
    if (k === 'defense') return Math.max(0, v * Math.max(0.2, 1 - P.torso.defPen) * (P.torso.shrunk ? 0.5 : 1));
    if (k === 'speed') {
      const legPen = (this.hasMech('lLeg') ? 0 : P.lLeg.spdPen) + (this.hasMech('rLeg') ? 0 : P.rLeg.spdPen) + P.torso.spdPen + am.spdPen;
      let m = 1;
      if (P.lLeg.shrunk) m *= 0.75;
      if (P.rLeg.shrunk) m *= 0.75;
      const bCount = (this.canUse('lLeg') ? 0 : 1) + (this.canUse('rLeg') ? 0 : 1);
      const maxSpd = this.weaponId === 'divineSpear' ? 22.0 : 10.0;
      if (bCount === 2) return clamp(v * 0.26 * m, 0.15, maxSpd);
      if (bCount === 1) return clamp(v * 0.48 * m, 0.22, maxSpd);
      return clamp(v * Math.max(0.2, 1 - legPen) * m, 0.15, maxSpd);
    }
    if (k === 'dodgeRate') return this.skills.has('superLuck') ? 99 : clamp(v, 0, 98);
    if (k === 'kbResist') return clamp(v, 0, 99);
    if (k === 'tenacity') return clamp(v, 0, 99);
    if (k === 'cdr') return clamp(v, 0, 95);
    return v;
  }

  initBody(x, y) {
    const s = this.scale;
    this.hip = mkN(x, y, 6 * s, 0.52);
    this.chest = mkN(x, y - 34 * s, 6 * s, 0.68);
    this.head = mkN(x, y - 56 * s, 12.5 * s, 0.85);
    this.lElbow = mkN(x - 16 * s, y - 24 * s, 4 * s, 1);
    this.lHand = mkN(x - 24 * s, y - 10 * s, 5 * s, 1.15);
    this.rElbow = mkN(x + 16 * s, y - 24 * s, 4 * s, 1);
    this.rHand = mkN(x + 24 * s, y - 10 * s, 5 * s, 1.15);
    this.lKnee = mkN(x + this.facing * 5 * s, y + 28 * s, 4.5 * s, 1);
    this.lFoot = mkN(x - 6 * s, y + 55 * s, 5.5 * s, 1.1);
    this.rKnee = mkN(x + this.facing * 7 * s, y + 28 * s, 4.5 * s, 1);
    this.rFoot = mkN(x + 6 * s, y + 55 * s, 5.5 * s, 1.1);
    this.nodes = [this.hip, this.chest, this.head, this.lElbow, this.lHand, this.rElbow, this.rHand, this.lKnee, this.lFoot, this.rKnee, this.rFoot];
    this.scarf = [];
    for (let i = 0; i < 6; i++) this.scarf.push({ x: x - this.facing * i * 6.2 * s, y: y - 56 * s, ox: x - this.facing * i * 6.2 * s, oy: y - 56 * s });
    this.trail = { lHand: [], rHand: [], lFoot: [], rFoot: [] };
    this.updateBoneLens();
  }

  shiftPosition(dx, dy) {
    for (const n of this.nodes) { n.x += dx; n.y += dy; n.ox = n.x; n.oy = n.y; }
    for (const sc of this.scarf) { sc.x += dx; sc.y += dy; sc.ox = sc.x; sc.oy = sc.y; }
    for (const k of ['lHand', 'rHand', 'lFoot', 'rFoot']) if (this.trail && this.trail[k]) this.trail[k] = [];
  }

  partAnchor(pk) {
    if (pk === 'head') return this.head;
    if (pk === 'torso') return { x: (this.hip.x + this.chest.x) * 0.5, y: (this.hip.y + this.chest.y) * 0.5 };
    if (pk === 'lArm') return { x: (this.lElbow.x + this.lHand.x) * 0.5, y: (this.lElbow.y + this.lHand.y) * 0.5 };
    if (pk === 'rArm') return { x: (this.rElbow.x + this.rHand.x) * 0.5, y: (this.rElbow.y + this.rHand.y) * 0.5 };
    if (pk === 'lLeg') return { x: (this.lKnee.x + this.lFoot.x) * 0.5, y: (this.lKnee.y + this.lFoot.y) * 0.5 };
    return { x: (this.rKnee.x + this.rFoot.x) * 0.5, y: (this.rKnee.y + this.rFoot.y) * 0.5 };
  }

  updateBoneLens() {
    const s = this.scale, P = this.parts, m = k => P[k].shrunk ? 0.55 : 1;
    this.links = [
      [this.hip, this.chest, 34 * s * m('torso'), 0.96],
      [this.chest, this.head, 22 * s * m('head'), 0.96],
      [this.chest, this.lElbow, 22 * s * m('lArm'), 0.90],
      [this.lElbow, this.lHand, 22 * s * m('lArm'), 0.90],
      [this.chest, this.rElbow, 22 * s * m('rArm'), 0.90],
      [this.rElbow, this.rHand, 22 * s * m('rArm'), 0.90],
      [this.hip, this.lKnee, 28 * s * m('lLeg'), 0.95],
      [this.lKnee, this.lFoot, 28 * s * m('lLeg'), 0.95],
      [this.hip, this.rKnee, 28 * s * m('rLeg'), 0.95],
      [this.rKnee, this.rFoot, 28 * s * m('rLeg'), 0.95],
    ];
    this.head.r = Math.max(4, 12.5 * s * m('head'));
    this.hip.r = Math.max(2, 6 * s);
    this.chest.r = Math.max(2, 6 * s);
    this.lFoot.r = Math.max(2, 5.5 * s);
    this.rFoot.r = Math.max(2, 5.5 * s);
  }

  releaseAllLinks() {
    if (this.tkTarget) { this.tkTarget.beingTkBy = null; this.tkTarget = null; this.tkTimer = 0; }
    this.grabTarget = null; this.suplexTarget = null; this.swingTarget = null;
    this.collarTarget = null; this.mountTarget = null; this.biteTarget = null;
    this.wolfMaulTarget = null; this.lockTarget = null; this.eatTarget = null;
    this.shadowPinTarget = null; this.shadowPinTimer = 0; this.evilGrabs = [];
    this.evilBlockTimer = 0; this.evilThreatTimer = 0;
  }

  getWeapon() { return WMAP[this.weaponId] || WMAP.none; }

  isGrounded() {
    if (isGravityRoom) return false;
    if (this.lFoot.onGround || this.rFoot.onGround) return true;
    const lvy = this.lFoot.y - this.lFoot.oy, rvy = this.rFoot.y - this.rFoot.oy;
    return (getSurf(this.lFoot.x, this.lFoot.y) - this.lFoot.y < this.lFoot.r + 4 && lvy >= -1.2)
      || (getSurf(this.rFoot.x, this.rFoot.y) - this.rFoot.y < this.rFoot.r + 4 && rvy >= -1.2);
  }

  nearWall() {
    if (isWindmillMap) return 0;
    const p = 42 * this.scale;
    return this.hip.x < WALL_L + p ? -1 : (this.hip.x > WALL_R - p ? 1 : 0);
  }

  isSkillReady(id) {
    if (this.absoluteStunTimer > 0 || isInsideDomain() || this.godActive || this.trueGodActive || this.demonKingActive || this.bloodGodActive) return false;
    const sk = SMAP[id];
    return this.skills.has(id) && sk && !sk.passive && (this.skillCooldowns[id] || 0) <= 0 && this.mp >= sk.mp;
  }

  useSkillCost(id) {
    const sk = SMAP[id]; if (!sk) return;
    this.mp = Math.max(0, this.mp - sk.mp);
    const st = (sk.mp > 0 && this.getWeapon().mpCdr) ? 0.5 : 1;
    this.skillCooldowns[id] = sk.cd * (1 - this.stat('cdr') / 100) * (chaosMode ? 0.5 : 1) * st;
  }
}

class Dragon {
  constructor(id, owner, elem, enterSide) {
    this.id = id;
    this.owner = owner;
    this.elem = elem;
    this.name = elem === 'fire' ? 'Rồng Lửa' : 'Rồng Băng';
    this.maxHp = Math.max(640, Math.round(owner.totalMaxHp() * 2.0));
    this.hp = this.maxHp;
    this.displayHp = this.maxHp;
    this.dead = false;

    this.facing = enterSide === -1 ? 1 : -1;
    this.x = enterSide === -1 ? WALL_L - 85 : WALL_R + 85;
    this.y = isGravityRoom ? H * 0.45 : FLOOR - 90;
    this.vx = 0; this.vy = 0;
    this.headX = this.x + this.facing * 72;
    this.headY = this.y - 24;

    this.phase = 'entering';
    this.airHits = 0;
    this.wingPhase = 0; this.walkPhase = 0; this.hurtFlash = 0;
    this.atkCd = 0.8; this.breathTimer = 0; this.breathTick = 0;
    this.biteAnim = 0; this.wingGustAnim = 0;
    this.grabbedEnemy = null; this.grabTimer = 0; this.grabTick = 0;
    this.leapTimer = 0; this.tentacleHoldTimer = 0; this.isWalking = false;
  }

  getSaddlePos() {
  const bob = this.phase === 'flying' ? Math.sin(this.wingPhase) * 9 : Math.abs(Math.sin(this.walkPhase)) * 5;
  return { x: this.x - this.facing * 14, y: this.y - 42 + bob };
  }

  getMouthPos() { return { x: this.headX + this.facing * 44, y: this.headY + 10 }; }

  isTargetFlying(f) {
    if (!f || f.isDragonProxy) return false;
    return !!(isGravityRoom || f.godActive || f.trueGodActive || f.demonKingActive || f.portalGodActive || f.isHovering || f.isJetpackFlying || (f.evilActive && f.hip.y < FLOOR - 135) || f.hip.y < FLOOR - 185);
  }

  pickTarget() {
    const enemies = fighters.filter(f => f !== this.owner && !f.dead && !f.ridingDragon && !Registry.isFriendly(this.owner, f));
    if (enemies.length) {
      const flyers = enemies.filter(f => this.isTargetFlying(f));
      const pool = flyers.length ? flyers : enemies;
      pool.sort((a, b) => dist(this.x, this.y, a.hip.x, a.hip.y) - dist(this.x, this.y, b.hip.x, b.hip.y));
      return pool[0];
    }
    const enemyDragons = dragons.filter(d => d !== this && !d.dead && d.owner !== this.owner && !Registry.isFriendly(this.owner, d.owner));
    if (enemyDragons.length) {
      const dr = enemyDragons[0];
      return {
        isDragonProxy: true, dragonRef: dr,
        hip: { x: dr.x, y: dr.y, ox: dr.x, oy: dr.y }, chest: { x: dr.x, y: dr.y - 16 },
        head: { x: dr.headX, y: dr.headY, r: 22 }, scale: 1.8, dead: false,
      };
    }
 	const enemyPets = Registry.getActivePets().filter(p => p.owner !== this.owner && !Registry.isFriendly(this.owner, p.owner));
    if (enemyPets.length) {
      const p = enemyPets[0];
      return {
        isDragonProxy: true, dragonRef: p,
        hip: { x: p.x, y: p.y, ox: p.x, oy: p.y }, chest: { x: p.x, y: p.y - 16 },
        head: { x: p.headX, y: p.headY, r: 24 }, scale: p.scale || 1.8, dead: false,
      };
    }
    return null;
  }

  dieNow(voidFall = false) {
    if (this.dead) return;
    this.dead = true; this.breathTimer = 0;
    if (this.grabbedEnemy) { this.grabbedEnemy = null; this.grabTimer = 0; }
    if (this.owner && this.owner.ridingDragon === this) {
      this.owner.ridingDragon = null;
      if (!voidFall) for (const n of this.owner.nodes) addV(n, rand(-4, 4), -7);
      spawnPopup(this.owner.head.x, this.owner.head.y - 26, voidFall ? 'RỒNG RƠI HƯ VÔ!' : 'RỒNG TAN BIẾN!', '#fbbf24', 15);
    }
    const burstCol = this.elem === 'fire' ? '#f97316' : '#7dd3fc';
    spawnRing(this.x, clamp(this.y, CEIL + 20, H - 30), burstCol, 190, 10);
    spawnParts(this.x, clamp(this.y, CEIL + 20, H - 30), burstCol, 34, 14, 32, 5.5);
    playSFX(voidFall ? 'voidFall' : 'explode'); shake = Math.max(shake, 16);
    const idx = dragons.indexOf(this); if (idx >= 0) dragons.splice(idx, 1);
    checkWinner();
  }

  takeDamage(rawDmg, atk, ix, iy, countHit = true) {
    if (this.dead || atk === this.owner || Registry.isFriendly(this.owner, atk)) return;
    const dmg = Math.max(1, Number(rawDmg) || 0);
    this.hp = Math.max(0, this.hp - dmg); this.hurtFlash = 1;
    if (atk && atk.matchStats) atk.matchStats.dmgDealt += dmg;
    spawnDmg(ix || this.x, iy || this.y - 20, dmg, this.elem === 'fire' ? '#fca5a5' : '#bae6fd', dmg > 28);
    spawnSparks(ix || this.x, iy || this.y, 0, -1, this.elem === 'fire' ? '#fb923c' : '#7dd3fc', 7, 7);

    if (this.phase === 'flying' && countHit && !isGravityRoom) {
      this.airHits++;
      if (this.airHits >= 30) {
        this.phase = 'grounded'; this.breathTimer = 0;
        if (this.grabbedEnemy) { this.grabbedEnemy = null; this.grabTimer = 0; }
        this.vy = 10; shake = Math.max(shake, 18); playSFX('roar');
        spawnRing(this.x, this.y, this.elem === 'fire' ? '#f97316' : '#38bdf8', 150, 8);
        spawnPopup(this.x, this.y - 54, 'RỒNG RƠI ĐẤT!', '#fde047', 17);
      }
    }
    if (this.hp <= 0) this.dieNow(false);
  }
}
