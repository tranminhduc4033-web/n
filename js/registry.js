'use strict';

// ================================================================
// PLUGIN REGISTRY (v14 - Cached Hooks)
// ================================================================
const Registry = {
  weapons: {},
  skills: {},
  gods: {},
  armors: {},
  modules: {},
  _everyCache: [],
  _hooks: {},
  _dirty: true,

  _invalidate() { this._dirty = true; },

  _ensureCache() {
    if (!this._dirty) return;
    this._dirty = false;
    const all = [];
    const seen = new Set();
    const pushMap = (map, kind) => {
      for (const id in map) {
        const d = map[id];
        if (!d || seen.has(d)) continue;
        seen.add(d);
        d._regKind = kind;
        all.push(d);
      }
    };
    pushMap(this.modules, 'module');
    pushMap(this.gods, 'god');
    pushMap(this.armors, 'armor');
    pushMap(this.skills, 'skill');
    pushMap(this.weapons, 'weapon');
    this._everyCache = all;

    const hookNames = [
      'onStartMatch', 'onInitFighter', 'onCalcStat', 'onCalcScale',
      'onUpdateAI', 'onUpdatePassive', 'onApplyRagdoll', 'onAttackSwing',
      'onPickHitPart', 'onIncomingDamage', 'onHit', 'onBlock', 'onDodge', 'onKill', 'onDeath',
      'onUpdateWorld', 'onDrawBackground', 'onDrawWorld', 'onDrawFighter',
      'onDrawCutscene', 'onFocusCamDone', 'getHUDTags', 'isGodActive',
      'isWaitingRevive', 'isZeroGrav', 'isMinorStunImmune', 'getActivePets',
      'canPickupWeapon', 'getPowerScore', 'isFriendly', 'onVictoryCheck'
    ];
    const hooks = {};
    for (const h of hookNames) hooks[h] = [];
    for (const d of all) {
      for (const h of hookNames) {
        if (typeof d[h] === 'function') hooks[h].push(d);
      }
    }
    this._hooks = hooks;
  },

  _applies(d, fighter) {
    if (!d) return false;
    if (d._regKind === 'module' || d._regKind === 'god') return true;
    if (d._regKind === 'skill') return !!(fighter && fighter.skills && fighter.skills.has(d.id));
    if (d._regKind === 'weapon') return !!(fighter && fighter.weaponId === d.id);
    if (d._regKind === 'armor') return !!(fighter && fighter.armor && PART_KEYS.some(pk => fighter.armor[pk].id === d.id));
    return false;
  },

  registerWeapon(def) {
    if (!def || !def.id) return;
    this.weapons[def.id] = def;
    if (typeof WMAP !== 'undefined') WMAP[def.id] = def;
    if (typeof WEAPONS !== 'undefined' && Array.isArray(WEAPONS)) {
      const idx = WEAPONS.findIndex(w => w.id === def.id);
      if (idx >= 0) WEAPONS[idx] = def;
      else WEAPONS.push(def);
    }
    this._invalidate();
  },

  registerSkill(def) {
    if (!def || !def.id) return;
    this.skills[def.id] = def;
    if (typeof SMAP !== 'undefined') SMAP[def.id] = def;
    if (typeof SKILLS !== 'undefined' && Array.isArray(SKILLS)) {
      const idx = SKILLS.findIndex(s => s.id === def.id);
      if (idx >= 0) SKILLS[idx] = def;
      else SKILLS.push(def);
    }
    if (def.deathExcl && typeof DEATH_EXCL !== 'undefined' && !DEATH_EXCL.includes(def.id)) {
      DEATH_EXCL.push(def.id);
    }
    if (def.petExcl && typeof PET_EXCL !== 'undefined' && !PET_EXCL.includes(def.id)) {
      PET_EXCL.push(def.id);
    }
    this._invalidate();
  },

  registerGod(def) {
    if (!def || !def.id) return;
    this.gods[def.id] = def;
    this._invalidate();
  },

  registerModule(def) {
    if (!def || !def.id) return;
    this.modules[def.id] = def;
    this._invalidate();
  },

  registerArmor(def) {
    if (!def || !def.id) return;
    this.armors[def.id] = def;
    if (typeof AMAP !== 'undefined') AMAP[def.id] = def;
    if (typeof ARMORS !== 'undefined' && Array.isArray(ARMORS)) {
      const idx = ARMORS.findIndex(a => a.id === def.id);
      if (idx >= 0) ARMORS[idx] = def;
      else ARMORS.push(def);
    }
    if (this._invalidate) this._invalidate();
  },

  isFriendly(a, b) {
    if (typeof ModeManager !== 'undefined' && ModeManager.isFriendly(a, b)) return true;
    if (!a || !b) return false;
    if (a === b) return true;
    this._ensureCache();
    const list = this._hooks.isFriendly;
    for (let i = 0; i < list.length; i++) {
      if (typeof list[i].isFriendly === 'function' && list[i].isFriendly(a, b)) return true;
    }
    return false;
  },

  runOnStartMatch() {
    this._ensureCache();
    for (const d of this._hooks.onStartMatch) d.onStartMatch();
  },

  runInitFighter(fighter) {
    this._ensureCache();
    for (const d of this._hooks.onInitFighter) {
      if (this._applies(d, fighter)) d.onInitFighter(fighter);
    }
  },

  runCalcStat(fighter, key, val) {
    this._ensureCache();
    let v = val;
    const list = this._hooks.onCalcStat;
    for (let i = 0; i < list.length; i++) {
      const d = list[i];
      const useSkill = d._regKind !== 'skill' || (fighter && fighter.skills && fighter.skills.has(d.id)) || d.globalStat;
      const useWep = d._regKind !== 'weapon' || (fighter && fighter.weaponId === d.id);
      if (useSkill && useWep) {
        const nv = d.onCalcStat(fighter, key, v);
        if (typeof nv === 'number' && !Number.isNaN(nv)) v = nv;
      }
    }
    return v;
  },

  runCalcScale(fighter, scale) {
    this._ensureCache();
    let sc = scale;
    for (const d of this._hooks.onCalcScale) {
      if (this._applies(d, fighter)) {
        const nsc = d.onCalcScale(fighter, sc);
        if (typeof nsc === 'number' && !Number.isNaN(nsc)) sc = nsc;
      }
    }
    return sc;
  },

  runUpdateAI(fighter, all, dt) {
    this._ensureCache();
    let skip = false;
    for (const d of this._hooks.onUpdateAI) {
      if (this._applies(d, fighter) && d.onUpdateAI(fighter, all, dt) === true) skip = true;
    }
    return skip;
  },

  runUpdatePassive(fighter, all, dt) {
    this._ensureCache();
    const list = this._hooks.onUpdatePassive;
    for (let i = 0; i < list.length; i++) list[i].onUpdatePassive(fighter, all, dt);
  },

  runApplyRagdoll(fighter, all) {
    this._ensureCache();
    let skip = false;
    for (const d of this._hooks.onApplyRagdoll) {
      if (this._applies(d, fighter) && d.onApplyRagdoll(fighter, all) === true) skip = true;
    }
    return skip;
  },

  runOnAttackSwing(fighter, type) {
    this._ensureCache();
    for (const d of this._hooks.onAttackSwing) {
      if (this._applies(d, fighter)) d.onAttackSwing(fighter, type);
    }
  },

  runFireRanged(fighter, opp, wid) {
    const w = fighter && this.weapons[wid];
    if (w && typeof w.onFireRanged === 'function') {
      return w.onFireRanged(fighter, opp, wid) !== false;
    }
    return false;
  },

  runPickHitPart(attacker, defender, defaultPart) {
    this._ensureCache();
    let pk = defaultPart;
    for (const d of this._hooks.onPickHitPart) {
      if (this._applies(d, attacker)) {
        const np = d.onPickHitPart(attacker, defender, pk);
        if (np) pk = np;
      }
    }
    return pk;
  },

  runOnIncomingDamage(atk, def, ctx) {
    this._ensureCache();
    const list = this._hooks.onIncomingDamage;
    // Chạy các plugin thuộc về bên TẤN CÔNG trước để thiết lập cờ: pierceAll, ignoreArmor, forceCrit...
    for (let i = 0; i < list.length; i++) {
      const d = list[i];
      if (this._applies(d, atk)) {
        if (d.onIncomingDamage(atk, def, ctx) === true || ctx.cancel) return true;
      }
    }
    // Sau đó chạy các plugin phòng thủ của bên BỊ ĐÁNH
    for (let i = 0; i < list.length; i++) {
      const d = list[i];
      if (!this._applies(d, atk)) {
        if (d.onIncomingDamage(atk, def, ctx) === true || ctx.cancel) return true;
      }
    }
    return false;
  },

  runOnBlock(defender, attacker, kind) {
    this._ensureCache();
    for (const d of this._hooks.onBlock) {
      if (this._applies(d, defender)) d.onBlock(defender, attacker, kind);
    }
  },

  runOnDodge(defender, attacker) {
    this._ensureCache();
    for (const d of this._hooks.onDodge) {
      if (this._applies(d, defender)) d.onDodge(defender, attacker);
    }
  },

  runOnHit(attacker, target, dmg, info) {
    this._ensureCache();
    for (const d of this._hooks.onHit) d.onHit(attacker, target, dmg, info);
  },

  runOnKill(killer, victim, isFinalDeath) {
    this._ensureCache();
    for (const d of this._hooks.onKill) d.onKill(killer, victim, isFinalDeath);
  },

  runOnDeath(victim) {
    this._ensureCache();
    for (const d of this._hooks.onDeath) {
      if (this._applies(d, victim) && d.onDeath(victim) === true) return true;
    }
    return false;
  },

  runUpdateWorld(dt, grav) {
    this._ensureCache();
    const list = this._hooks.onUpdateWorld;
    for (let i = 0; i < list.length; i++) list[i].onUpdateWorld(dt, grav);
  },

  runDrawBackground(ctx) {
    this._ensureCache();
    let over = false;
    for (const d of this._hooks.onDrawBackground) {
      if (d.onDrawBackground(ctx) === true) over = true;
    }
    return over;
  },

  runDrawWorld(ctx) {
    this._ensureCache();
    const list = this._hooks.onDrawWorld;
    for (let i = 0; i < list.length; i++) {
      ctx.save();
      try { list[i].onDrawWorld(ctx); }
      finally { ctx.restore(); }
    }
  },

  runDrawFighter(ctx, fighter) {
    this._ensureCache();
    const list = this._hooks.onDrawFighter;
    for (let i = 0; i < list.length; i++) {
      ctx.save();
      try { list[i].onDrawFighter(ctx, fighter); }
      finally { ctx.restore(); }
    }
  },

  runDrawWeapon(ctx, fighter, w, s) {
    const def = this.weapons[w.id];
    if (def && typeof def.onDrawWeapon === 'function') {
      def.onDrawWeapon(ctx, fighter, w, s);
      return true;
    }
    return false;
  },

  runDrawCutscene(ctx, focusCam, t) {
    this._ensureCache();
    for (const d of this._hooks.onDrawCutscene) {
      if (d.onDrawCutscene(ctx, focusCam, t) === true) return true;
    }
    return false;
  },

  runFocusCamDone(done) {
    this._ensureCache();
    for (const d of this._hooks.onFocusCamDone) d.onFocusCamDone(done);
  },

  runGetHUDTags(fighter) {
    this._ensureCache();
    let tags = '';
    for (const d of this._hooks.getHUDTags) tags += (d.getHUDTags(fighter) || '');
    return tags;
  },

  isGodActive(fighter) {
    if (!fighter) return false;
    this._ensureCache();
    for (const d of this._hooks.isGodActive) {
      if (d.isGodActive(fighter)) return true;
    }
    return false;
  },

  isWaitingRevive(fighter) {
    if (!fighter) return false;
    this._ensureCache();
    for (const d of this._hooks.isWaitingRevive) {
      if (d.isWaitingRevive(fighter)) return true;
    }
    return false;
  },

  isZeroGrav(fighter) {
    if (!fighter) return false;
    this._ensureCache();
    for (const d of this._hooks.isZeroGrav) {
      if (d.isZeroGrav(fighter)) return true;
    }
    return false;
  },

  isMinorStunImmune(fighter) {
    if (!fighter) return false;
    this._ensureCache();
    for (const d of this._hooks.isMinorStunImmune) {
      if (d.isMinorStunImmune(fighter)) return true;
    }
    return false;
  },

  getActivePets() {
    this._ensureCache();
    const out = [];
    for (const d of this._hooks.getActivePets) {
      const list = d.getActivePets();
      if (Array.isArray(list)) for (const p of list) if (p && !p.dead) out.push(p);
    }
    return out;
  },

  canPickupWeapon(fighter) {
    this._ensureCache();
    for (const d of this._hooks.canPickupWeapon) {
      if (this._applies(d, fighter) && d.canPickupWeapon(fighter) === false) return false;
    }
    return true;
  },

  runPowerScore(cfg) {
    this._ensureCache();
    let pts = 0;
    for (const d of this._hooks.getPowerScore) pts += (d.getPowerScore(cfg) || 0);
    return pts;
  },
};
