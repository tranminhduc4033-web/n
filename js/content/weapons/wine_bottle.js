'use strict';

// ================================================================
// WEAPON: RƯỢU (Ném hoặc Tự uống -> Say -90% CX / +90% Crit; Đập vỡ chai gây chảy máu)
// ================================================================
(() => {
  const bottles = [];

  function makeDrunk(f) {
    if (!f || f.dead || isGodLike(f)) return;
    f.pluginData._drunkTimer = 10.0;
    spawnPopup(f.head.x, f.head.y - 28, 'SAY RƯỢU (-90% CX · +90% CRIT)!', '#4ade80', 14);
    playSFX('boing');
  }

  Registry.registerModule({
    id: 'wineDrunkModule',
    onCalcStat(fighter, key, val) {
      if ((fighter.pluginData._drunkTimer || 0) <= 0) return val;
      if (key === 'accuracy') return Math.max(5, val * 0.10);
      if (key === 'critRate') return Math.min(100, val + 90);
      return val;
    },
    onUpdatePassive(fighter, all, dt) {
      const d = fighter.pluginData;
      if ((d._drunkTimer || 0) > 0) {
        d._drunkTimer = Math.max(0, d._drunkTimer - dt);
        fighter.commitMode = 'RUSH';
        if (fighter.state === 'BLOCK') fighter.state = 'RUN';
        if (!fighter.dead && Math.random() < 0.08) spawnParts(fighter.head.x, fighter.head.y - 12, '#86efac', 1, 2, 12, 2.5);
      }
      if (fighter.weaponId === 'wineBottle' && !fighter.dead && fighter.stun <= 0 && fighter.absoluteStunTimer <= 0) {
        if (!d._wineState) d._wineState = 'full';
        if (d._wineState === 'full') {
          d._wineDecisionCd = (d._wineDecisionCd === undefined ? 0.8 : d._wineDecisionCd) - dt;
          if (d._wineDecisionCd <= 0) {
            const opp = fighter.pickTarget(all);
            if (Math.random() < 0.50 || !opp || opp.isDragonProxy) {
              d._wineState = 'drunkFull';
              makeDrunk(fighter);
              spawnPopup(fighter.head.x, fighter.head.y - 44, 'TU CHAI RƯỢU!', '#a3e635', 14);
            } else {
              fighter.weaponId = 'none';
              d._wineState = null;
              const a = Math.atan2(opp.chest.y - fighter.rHand.y - 24, opp.chest.x - fighter.rHand.x);
              bottles.push({
                owner: fighter, x: fighter.rHand.x, y: fighter.rHand.y,
                vx: Math.cos(a) * 16, vy: Math.sin(a) * 16 - 3, rot: 0, life: 2.2,
              });
              spawnPopup(fighter.head.x, fighter.head.y - 24, 'NÉM RƯỢU!', '#4ade80', 14);
              playSFX('slipper');
            }
          }
        }
      }
    },
    onIncomingDamage(atk, def, ctx) {
      if (ctx.phase !== 'pre' || !atk || atk.weaponId !== 'wineBottle' || !ctx.isMeleeBody || ctx.isDot) return false;
      if (atk.pluginData._wineState === 'drunkFull') {
        atk.pluginData._wineState = 'broken';
        if (!isGodLike(def) && !Registry.isMinorStunImmune(def)) {
          def.stun = Math.max(def.stun, 1.5);
        }
        const kbM = 1 - def.stat('kbResist') / 100;
        for (const n of def.nodes) addV(n, ctx.kbx * kbM * 0.5, ctx.kby * kbM * 0.5);
        spawnArmorShards(ctx.ix, ctx.iy, '#22c55e', 10);
        spawnPopup(def.head.x, def.head.y - 30, 'BỘP! CHOÁNG 1.5s · VỠ CHAI!', '#86efac', 15);
        playSFX('shatter');
        ctx.cancel = true;
        return true;
      }
      return false;
    },
    onHit(attacker, target, dmg, info) {
      if (!attacker || attacker.weaponId !== 'wineBottle' || !target || target.dead || info.isDot || !info.isMeleeBody) return;
      if (attacker.pluginData._wineState === 'broken' && !isGodLike(target)) {
        target.bleedTimer = Math.max(target.bleedTimer, 4.0);
        target.bleedOwner = attacker;
        spawnPopup(target.head.x, target.head.y - 24, 'RÁCH DA (CHẢY MÁU)!', '#ef4444', 12);
      }
    },
  });

  Registry.registerWeapon({
    id: 'wineBottle',
    name: 'Chai Rượu (Say · Vỡ Chai)',
    type: 'melee',
    range: 42,
    dmg: 1.25,
    kb: 1.15,
    cd: 0.34,
    color: '#16a34a',
    getPowerScore(cfg) {
      return cfg.weapon === 'wineBottle' ? 24 : 0;
    },
    onStartMatch() {
      bottles.length = 0;
    },
    onInitFighter(f) {
      f.pluginData._wineState = 'full';
      f.pluginData._wineDecisionCd = 0.7;
    },
    onUpdateWorld(dt, grav) {
      for (let i = bottles.length - 1; i >= 0; i--) {
        const b = bottles[i];
        b.life -= dt;
        b.vy += (isGravityRoom ? 0.04 : grav * 0.4);
        b.x += b.vx; b.y += b.vy; b.rot += 0.25;
        let hit = false;
        for (const f of fighters) {
          if (f === b.owner || f.dead || Registry.isFriendly(b.owner, f)) continue;
          if (dist(b.x, b.y, f.chest.x, f.chest.y) < 28 * f.scale) {
            hit = true;
            spawnArmorShards(b.x, b.y, '#22c55e', 9);
            playSFX('shatter');
            dealDamage(b.owner, f, 10, b.x, b.y, Math.sign(b.vx) * 8, -4, false, 'shatter', null, 'head', true);
            if (Math.random() < 0.50) makeDrunk(f);
            break;
          }
        }
        const sy = getSurf(b.x, b.y);
        if (hit || b.life <= 0 || b.y > sy - 6) {
          if (!hit) { spawnArmorShards(b.x, b.y, '#22c55e', 7); playSFX('shatter'); }
          bottles.splice(i, 1);
        }
      }
    },
    onDrawWorld(ctx) {
      for (const b of bottles) {
        ctx.save();
        ctx.translate(b.x, b.y);
        ctx.rotate(b.rot);
        ctx.fillStyle = '#15803d';
        ctx.strokeStyle = '#86efac';
        ctx.lineWidth = 1.6;
        ctx.fillRect(-10, -4, 15, 8);
        ctx.fillRect(5, -2.5, 6, 5);
        ctx.restore();
      }
    },
    onDrawWeapon(ctx, fighter, w, s) {
      const broken = fighter.pluginData._wineState === 'broken';
      ctx.fillStyle = '#15803d';
      ctx.strokeStyle = '#86efac';
      ctx.lineWidth = 1.5 * s;
      if (!broken) {
        ctx.fillRect(-4 * s, -3 * s, 10 * s, 6 * s);
        ctx.fillRect(6 * s, -5.5 * s, 22 * s, 11 * s);
        ctx.strokeRect(6 * s, -5.5 * s, 22 * s, 11 * s);
        ctx.fillStyle = '#fef3c7';
        ctx.fillRect(12 * s, -5 * s, 9 * s, 10 * s);
      } else {
        ctx.beginPath();
        ctx.moveTo(-4 * s, -3 * s);
        ctx.lineTo(14 * s, -5 * s);
        ctx.lineTo(22 * s, -2 * s);
        ctx.lineTo(16 * s, 1 * s);
        ctx.lineTo(24 * s, 4 * s);
        ctx.lineTo(12 * s, 5 * s);
        ctx.lineTo(-4 * s, 3 * s);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }
    },
  });
})();