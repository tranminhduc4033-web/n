'use strict';

// ================================================================
// SKILL: ZOMBIE (Biến đổi phủ xương khớp chuẩn + dáng bước sát đất + lây 20%)
// ================================================================
(() => {
  function turnFullZombie(f) {
    const d = f.pluginData;
    if (d._zFull) return;
    d._zFull = true;
    d._zStage = 3;
    f.weaponId = 'none';
    f.weaponUpgraded = false;
    for (const p of Object.values(f.parts)) {
      p.max = Math.round(p.max * 5);
      p.hp = Math.round(Math.max(p.max * 0.65, p.hp * 5));
      p.broken = false;
    }
    f.hp = Math.round(f.totalHp());
    f.displayHp = f.hp;
    spawnRing(f.hip.x, f.hip.y, '#22c55e', 140, 9);
    spawnPopup(f.head.x, f.head.y - 34, '🧟 HÓA ZOMBIE (×5 TRÂU)!', '#86efac', 18);
    playSFX('roar');
  }

  Registry.registerSkill({
    id: 'zombie',
    name: 'Zombie',
    cat: 'evolution',
    mp: 0,
    cd: 999,
    passive: true,
    globalStat: true,
    getPowerScore(cfg) {
      return cfg.skills.includes('zombie') ? 55 : 0;
    },
    onInitFighter(fighter) {
      fighter.pluginData._zStage = 1;
      fighter.pluginData._zTimer = 0;
      fighter.pluginData._zFull = false;
    },
    onCalcStat(fighter, key, val) {
      if (fighter.pluginData._zFull) {
        if (key === 'defense') return val * 2 + 12;
        if (key === 'kbResist') return Math.min(99, val + 35);
      }
      return val;
    },
    onUpdatePassive(fighter, all, dt) {
      if (fighter.dead) return;
      const d = fighter.pluginData;
      if (!d._zStage || d._zFull) return;
      if (isGodLike(fighter)) {
        d._zStage = 0;
        return;
      }
      d._zTimer = (d._zTimer || 0) + dt;
      if (d._zTimer >= 2.0) {
        d._zTimer -= 2.0;
        d._zStage++;
        spawnParts(fighter.chest.x, fighter.chest.y, '#4ade80', 8, 4, 18, 3);
        if (d._zStage >= 3) {
          turnFullZombie(fighter);
        } else {
          spawnPopup(fighter.head.x, fighter.head.y - 24, `BIẾN ĐỔI (${d._zStage}/3)...`, '#86efac', 12);
        }
      }
    },
    onUpdateAI(fighter, all, dt) {
      if (!fighter.pluginData._zFull || fighter.dead || fighter.stun > 0 || fighter.absoluteStunTimer > 0) return false;
      const opp = fighter.pickTarget(all);
      if (!opp) return false;
      const dx = opp.hip.x - fighter.hip.x;
      fighter.facing = dx >= 0 ? 1 : -1;
      fighter.state = 'RUN';
      fighter.commitMode = 'RUSH';
      const d = dist(fighter.hip.x, fighter.hip.y, opp.hip.x, opp.hip.y);
      fighter.pluginData._zBiteCd = Math.max(0, (fighter.pluginData._zBiteCd || 0) - dt);
      if (d > 48 * fighter.scale) {
        addV(fighter.hip, fighter.facing * 1.15, 0);
        if (opp.hip.y < fighter.hip.y - 90 && fighter.isGrounded() && fighter.jumpCooldown <= 0) {
          fighter.jump(fighter.facing * 7, -13);
        }
      } else if (fighter.pluginData._zBiteCd <= 0) {
        fighter.pluginData._zBiteCd = 0.72;
        dealDamage(fighter, opp, Math.max(10, fighter.stat('damage') * 1.05), opp.chest.x, opp.chest.y, fighter.facing * 8, -3, false, 'hit', 'CẮN!', 'torso', true, true);
        if (!opp.isDragonProxy && !opp.dead && !isGodLike(opp) && !opp.pluginData._zStage && Math.random() < 0.20) {
          opp.pluginData._zStage = 1;
          opp.pluginData._zTimer = 0;
          spawnPopup(opp.head.x, opp.head.y - 30, '☣️ NHIỄM ZOMBIE!', '#4ade80', 15);
        }
      }
      return true;
    },
    onApplyRagdoll(fighter) {
      if (!fighter.pluginData._zFull || fighter.dead || fighter.stun > 0 || fighter.absoluteStunTimer > 0) return false;
      const s = fighter.scale, f = fighter.facing, hx = fighter.hip.x, hy = fighter.hip.y;
      const sy = Math.min(FLOOR, getSurf(hx, hy));
      const grounded = fighter.isGrounded();
      if (grounded && !isGravityRoom) {
        pullY(fighter.hip, sy - fighter.rFoot.r - 52 * s, 0.30, 0.35);
      }
      // Lưng gù chúi tới + đầu ngoẹo + 2 tay zombie giơ thẳng về trước
      pullRel(fighter.chest, fighter.hip, hx + f * 14 * s, hy - 31 * s, 0.26, 0.26, 0.45);
      pullRel(fighter.head, fighter.chest, fighter.chest.x + f * 10 * s, fighter.chest.y - 19 * s, 0.25, 0.25, 0.4);
      const sway = Math.sin(fighter.phase * 1.3) * 4 * s;
      if (fighter.canUse('lArm')) pullRel(fighter.lHand, fighter.chest, fighter.chest.x + f * 38 * s, fighter.chest.y - 2 * s + sway, 0.28, 0.24, 0.2);
      if (fighter.canUse('rArm')) pullRel(fighter.rHand, fighter.chest, fighter.chest.x + f * 42 * s, fighter.chest.y + 4 * s - sway, 0.28, 0.24, 0.2);
      const mv = Math.abs(fighter.hip.x - fighter.hip.ox) > 0.8;
      const p = fighter.phase * (mv ? 1.1 : 0.25);
      const str = grounded && mv ? 16 * s : 8 * s;
      const footY = grounded && !isGravityRoom ? sy - fighter.lFoot.r : hy + 53 * s;
      if (fighter.canUse('lLeg')) pullRel(fighter.lFoot, fighter.hip, hx + Math.sin(p) * str, footY - (mv ? Math.max(0, Math.cos(p)) * 7 * s : 0), 0.28, 0.25, 0.22);
      if (fighter.canUse('rLeg')) pullRel(fighter.rFoot, fighter.hip, hx + Math.sin(p + Math.PI) * str, footY - (mv ? Math.max(0, Math.cos(p + Math.PI)) * 7 * s : 0), 0.28, 0.25, 0.22);
      return true;
    },
    onDrawFighter(ctx, f) {
      if (!f.dead && f.isInvisible && f.isInvisible()) ctx.globalAlpha *= 0.14;
      const st = f.pluginData._zStage || 0;
      if (!st || f.voidDead) return;
      const s = f.scale, eaten = f.eatenParts || {};
      const skinCol = st === 1 ? 'rgba(163,230,53,.45)' : (st === 2 ? 'rgba(74,222,128,.75)' : '#4d7c0f');
      const limbCol = st === 1 ? 'rgba(134,239,172,.42)' : (st === 2 ? 'rgba(34,197,94,.72)' : '#3f6212');
      const seg = (a, b, w, c) => {
        ctx.strokeStyle = c;
        ctx.lineWidth = Math.max(2, w * s);
        ctx.beginPath();
        ctx.moveTo(a.x, a.y);
        ctx.lineTo(b.x, b.y);
        ctx.stroke();
      };

      ctx.save();
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      if (!eaten.lLeg) { seg(f.hip, f.lKnee, 9, limbCol); seg(f.lKnee, f.lFoot, 8, limbCol); }
      if (!eaten.lArm) { seg(f.chest, f.lElbow, 8, limbCol); seg(f.lElbow, f.lHand, 7.5, limbCol); }
      if (!eaten.torso) {
        seg(f.hip, f.chest, 12.5, skinCol);
        if (st >= 3) {
          // Áo rách nâu sẫm + vệt xương sườn
          const mx = (f.hip.x + f.chest.x) * 0.5, my = (f.hip.y + f.chest.y) * 0.5;
          ctx.fillStyle = '#451a03';
          ctx.beginPath();
          ctx.ellipse(mx, my, 8.5 * s, 15 * s, Math.atan2(f.chest.y - f.hip.y, f.chest.x - f.hip.x) + Math.PI / 2, 0, 6.283);
          ctx.fill();
          ctx.strokeStyle = '#e2e8f0';
          ctx.lineWidth = 1.6 * s;
          for (let ry = -6; ry <= 4; ry += 5) {
            ctx.beginPath();
            ctx.moveTo(mx - 4 * s, my + ry * s);
            ctx.lineTo(mx + 4 * s, my + (ry + 1) * s);
            ctx.stroke();
          }
        }
      }
      if (!eaten.head) {
        seg(f.chest, f.head, 8, skinCol);
        ctx.fillStyle = skinCol;
        ctx.beginPath();
        ctx.arc(f.head.x, f.head.y, f.head.r, 0, 6.283);
        ctx.fill();
        if (st >= 2) {
          // Mắt zombie phát sáng
          const ex = f.head.x + f.facing * 5 * s, ey = f.head.y + 1 * s;
          ctx.fillStyle = st >= 3 ? '#ef4444' : '#bef264';
          setGlow(ctx, st >= 3 ? '#ef4444' : '#a3e635', 10);
          ctx.beginPath();
          ctx.arc(ex, ey, 2.8 * s, 0, 6.283);
          ctx.fill();
          ctx.shadowBlur = 0;
        }
      }
      if (!eaten.rLeg) { seg(f.hip, f.rKnee, 9.5, limbCol); seg(f.rKnee, f.rFoot, 8.5, limbCol); }
      if (!eaten.rArm) { seg(f.chest, f.rElbow, 8.5, limbCol); seg(f.rElbow, f.rHand, 8, limbCol); }
      ctx.restore();
	  if (!f.pixelTimer) {
        f.drawArmor(ctx);
        if (!f.bloodGodActive && f.weaponId !== 'none' && f.canUse('rArm') && !(f.eatenParts && f.eatenParts.rArm)) {
          f.drawWeapon(ctx);
        }
      }
    },
    getHUDTags(fighter) {
      if (fighter.pluginData._zFull) return ' 🧟';
      if ((fighter.pluginData._zStage || 0) > 0) return ' ☣️';
      return '';
    },
  });
})();