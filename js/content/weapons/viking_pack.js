'use strict';

// ================================================================
// WEAPON PACK: VIKING (Rìu Viking, Khiên Viking, Búa Sấm)
// ================================================================
(() => {
  const BOOST_STATS = ['damage', 'speed', 'attackSpeed', 'defense', 'critRate', 'critDamage', 'kbResist', 'tenacity', 'armorPen'];

  Registry.registerWeapon({
    id: 'vikingAxe',
    name: 'Rìu Viking',
    type: 'melee',
    range: 62,
    dmg: 1.65,
    kb: 1.55,
    cd: 0.36,
    critBonus: 12,
    color: '#94a3b8',
    getPowerScore(cfg) {
      return cfg.weapon === 'vikingAxe' ? 28 : 0;
    },
    onDrawWeapon(ctx, fighter, w, s) {
      ctx.strokeStyle = '#78350f';
      ctx.lineWidth = 5 * s;
      ctx.beginPath();
      ctx.moveTo(-16 * s, 0);
      ctx.lineTo(50 * s, 0);
      ctx.stroke();

      ctx.fillStyle = fighter.weaponUpgraded ? '#fef08a' : '#cbd5e1';
      ctx.strokeStyle = '#1e293b';
      ctx.lineWidth = 2 * s;
      ctx.beginPath();
      ctx.moveTo(34 * s, -2 * s);
      ctx.quadraticCurveTo(56 * s, -22 * s, 52 * s, 2 * s);
      ctx.quadraticCurveTo(56 * s, 26 * s, 28 * s, 18 * s);
      ctx.lineTo(32 * s, 2 * s);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#f59e0b';
      ctx.fillRect(30 * s, -4 * s, 6 * s, 8 * s);
    },
  });

  Registry.registerWeapon({
    id: 'vikingShield',
    name: 'Khiên Viking',
    type: 'melee',
    range: 34,
    dmg: 0.90,
    kb: 1.60,
    cd: 0.42,
    blockBonus: true,
    color: '#b45309',
    getPowerScore(cfg) {
      return cfg.weapon === 'vikingShield' ? 32 : 0;
    },
    onCalcStat(fighter, key, val) {
      if (key === 'defense') return val * 1.25 + 8;
      if (key === 'kbResist') return Math.min(99, val + 12);
      return val;
    },
    onIncomingDamage(atk, def, ctx) {
      if (ctx.phase !== 'pre' || def.weaponId !== 'vikingShield') return false;
      if (ctx.pierceAll || ctx.isBloodSkill || ctx.isDot || !ctx.isPhysical || !atk) return false;
      if (!def.canUse('rArm') || def.bloodGodActive || def.absoluteStunTimer > 0) return false;
      const inFront = def.facing === (atk.hip.x >= def.hip.x ? 1 : -1);
      const inY = Math.abs(ctx.iy - def.rHand.y) < 46 * def.scale;
      if (inFront && inY) {
        spawnSparks(def.rHand.x + def.facing * 16, ctx.iy, def.facing, -0.2, '#fbbf24', 10, 9);
        spawnPopup(def.rHand.x, def.rHand.y - 26, 'KHIÊN VIKING ĐỠ!', '#fde047', 12);
        playSFX('block');
        Registry.runOnBlock(def, atk, 'vikingShield');
        ctx.cancel = true;
        return true;
      }
      return false;
    },
    onDrawWeapon(ctx, fighter, w, s) {
      ctx.fillStyle = '#92400e';
      ctx.strokeStyle = '#cbd5e1';
      ctx.lineWidth = 3.2 * s;
      ctx.beginPath();
      ctx.ellipse(14 * s, 0, 10 * s, 26 * s, 0, 0, 6.283);
      ctx.fill();
      ctx.stroke();

      ctx.strokeStyle = '#78350f';
      ctx.lineWidth = 1.6 * s;
      for (let y = -16; y <= 16; y += 8) {
        ctx.beginPath();
        ctx.moveTo(6 * s, y * s);
        ctx.lineTo(22 * s, y * s);
        ctx.stroke();
      }
      ctx.fillStyle = '#cbd5e1';
      ctx.beginPath();
      ctx.arc(14 * s, 0, 5.5 * s, 0, 6.283);
      ctx.fill();
    },
  });

  Registry.registerWeapon({
    id: 'thorHammer',
    name: 'Búa Sấm',
    type: 'melee',
    range: 56,
    dmg: 1.85,
    kb: 2.0,
    cd: 0.44,
    critBonus: 15,
    heavy: true,
    divine: true,
    color: '#38bdf8',
    getPowerScore(cfg) {
      return cfg.weapon === 'thorHammer' ? 86 : 0;
    },
    onCalcStat(fighter, key, val) {
      if (BOOST_STATS.includes(key)) return val * 2;
      return val;
    },
    onAttackSwing(fighter) {
      if (fighter.weaponId !== 'thorHammer' || fighter.dead || !fighter.canUse('rArm')) return;
      if (fighter.pluginData._thorLock) return;
      fighter.pluginData._thorLock = true;
      try {
        const enemies = fighters.filter(o => o !== fighter && !o.dead && !Registry.isFriendly(fighter, o));
        const pets = Registry.getActivePets().filter(p => p.owner !== fighter && !Registry.isFriendly(fighter, p.owner));
        let lx = clamp(fighter.hip.x + fighter.facing * 95, WALL_L + 20, WALL_R - 20);
        if (enemies.length) {
          enemies.sort((a, b) => dist(fighter.hip.x, fighter.hip.y, a.hip.x, a.hip.y) - dist(fighter.hip.x, fighter.hip.y, b.hip.x, b.hip.y));
          lx = clamp(enemies[0].hip.x, WALL_L + 20, WALL_R - 20);
        } else if (pets.length) {
          lx = clamp(pets[0].x, WALL_L + 20, WALL_R - 20);
        }
        lightnings.push({ x: lx, life: 0.36, owner: fighter, divine: false });
        addDecal(lx, FLOOR - 1, 'scorch', 18);
        playSFX('lightning');
        shake = Math.max(shake, 8);
        for (const en of enemies) {
          if (Math.abs(en.hip.x - lx) < 58) {
            if (dealDamage(fighter, en, fighter.stat('damage') * 0.65, en.chest.x, en.chest.y, rand(-4, 4), -6, false, 'hit', 'SÉT!', 'torso', false) && !en.dead && !isGodLike(en) && !Registry.isMinorStunImmune(en)) en.shockTimer = 0.4;
          }
        }
        for (const dr of dragons) {
          if (!dr.dead && dr.owner !== fighter && !Registry.isFriendly(fighter, dr.owner) && Math.abs(dr.x - lx) < 68) {
            dr.takeDamage(fighter.stat('damage') * 0.65, fighter, dr.x, dr.y, true);
          }
        }
        for (const p of pets) {
          if (Math.abs(p.x - lx) < 68 && typeof p.takeDamage === 'function') {
            p.takeDamage(fighter.stat('damage') * 0.65, fighter, p.x, p.y, true);
          }
        }
      } finally {
        fighter.pluginData._thorLock = false;
      }
    },
    onDrawWeapon(ctx, fighter, w, s) {
      setGlow(ctx, '#38bdf8', 18);
      ctx.strokeStyle = '#78350f';
      ctx.lineWidth = 4.8 * s;
      ctx.beginPath();
      ctx.moveTo(-14 * s, 0);
      ctx.lineTo(36 * s, 0);
      ctx.stroke();

      ctx.fillStyle = '#475569';
      ctx.strokeStyle = '#7dd3fc';
      ctx.lineWidth = 2.2 * s;
      ctx.beginPath();
      ctx.roundRect(24 * s, -15 * s, 26 * s, 30 * s, 4 * s);
      ctx.fill();
      ctx.stroke();

      ctx.strokeStyle = '#e0f2fe';
      ctx.lineWidth = 1.6 * s;
      ctx.beginPath();
      ctx.moveTo(30 * s, -9 * s);
      ctx.lineTo(37 * s, 0);
      ctx.lineTo(32 * s, 2 * s);
      ctx.lineTo(42 * s, 10 * s);
      ctx.stroke();

      if (Math.random() < 0.35) {
        ctx.strokeStyle = '#38bdf8';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(36 * s, -15 * s);
        ctx.lineTo(36 * s + rand(-8, 8) * s, -24 * s);
        ctx.stroke();
      }
    },
  });
})();
