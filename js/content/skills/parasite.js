'use strict';

// ================================================================
// SKILL: KÝ SINH TRÙNG (Đỡ 3s/lần -> 7 lần nuốt vật chủ: ×1.5 To · ×3 Chỉ số · Miễn vật lý)
// ================================================================
(() => {
  const BOOST = ['damage', 'speed', 'attackSpeed', 'defense', 'critRate', 'critDamage', 'kbResist', 'tenacity'];

  Registry.registerSkill({
    id: 'parasite',
    name: 'Ký Sinh Trùng',
    cat: 'evolution',
    mp: 0,
    cd: 999,
    passive: true,
    getPowerScore(cfg) {
      return cfg.skills.includes('parasite') ? 76 : 0;
    },
    onInitFighter(f) {
      f.pluginData._paraStacks = 0;
      f.pluginData._paraBlockCd = 0;
      f.pluginData._paraFull = false;
      f.pluginData._paraGrabTarget = null;
      f.pluginData._paraGrabTimer = 0;
      f.pluginData._paraGrabCd = 2.0;
      f.pluginData._paraGrabTick = 0;
    },
    onCalcScale(f, sc) {
      return (f && f.pluginData && f.pluginData._paraFull) ? sc * 1.5 : sc;
    },
    onCalcStat(f, key, val) {
      if (f && f.pluginData && f.pluginData._paraFull && BOOST.includes(key)) return val * 3;
      return val;
    },
    onIncomingDamage(atk, def, ctx) {
      if (ctx.phase !== 'pre' || !def || !def.skills || !def.skills.has('parasite') || ctx.isDot || ctx.pierceAll || ctx.isBloodSkill) return false;
      const d = def.pluginData;

      // Đã ký sinh hoàn toàn -> Miễn nhiễm toàn bộ đòn tấn công vật lý
      if (d._paraFull) {
        if (ctx.isPhysical) {
          spawnParts(ctx.ix, ctx.iy, '#65a30d', 6, 4, 14, 3);
          spawnPopup(def.head.x, def.head.y - 26, 'NHỚP NHÁP (MIỄN VẬT LÝ)!', '#a3e635', 12);
          ctx.cancel = true;
          return true;
        }
        return false;
      }

      // Chưa đủ 7 lần -> 3s phóng ra đỡ 1 lần và chiếm thêm 1 phần cơ thể
      if ((d._paraBlockCd || 0) <= 0) {
        d._paraBlockCd = 3.0;
        d._paraStacks = (d._paraStacks || 0) + 1;
        spawnRing(def.chest.x, def.chest.y, '#84cc16', 78, 6);
        spawnParts(ctx.ix, ctx.iy, '#4d7c0f', 10, 6, 18, 3.5);
        playSFX('spit');
        spawnPopup(def.head.x, def.head.y - 28, `KÝ SINH ĐỠ (${d._paraStacks}/7)!`, '#a3e635', 14);

        if (d._paraStacks >= 7) {
          d._paraFull = true;
          def.scale = def.calcScale();
          def.updateBoneLens();
          flashAlpha = 0.42;
          shake = Math.max(shake, 18);
          playSFX('demon');
          spawnRing(def.hip.x, def.hip.y, '#84cc16', 210, 11);
          spawnPopup(def.head.x, def.head.y - 38, '🦠 KÝ SINH TOÀN BỘ (×3 · MIỄN VẬT LÝ)!', '#bef264', 19);
        }
        ctx.cancel = true;
        return true;
      }
      return false;
    },
    onUpdatePassive(fighter, all, dt) {
      if (!fighter.skills.has('parasite') || fighter.dead) return;
      const d = fighter.pluginData;
      d._paraBlockCd = Math.max(0, (d._paraBlockCd || 0) - dt);

      if (!d._paraFull || fighter.stun > 0 || fighter.absoluteStunTimer > 0) {
        d._paraGrabTarget = null;
        return;
      }

      // Tay nhớp nháp cuốn chặt con mồi
      if (d._paraGrabTarget) {
        const t = d._paraGrabTarget;
        d._paraGrabTimer -= dt;
        d._paraGrabTick -= dt;
        if (t.dead || d._paraGrabTimer <= 0) {
          d._paraGrabTarget = null;
          d._paraGrabCd = 3.6;
        } else {
          const tx = fighter.chest.x + fighter.facing * 78 * fighter.scale;
          const ty = fighter.chest.y - 6;
          pullW(t.hip, tx, ty, 0.36, 0.22);
          if (!isGodLike(t)) t.stun = Math.max(t.stun, 0.24);
          if (d._paraGrabTick <= 0) {
            d._paraGrabTick = 0.32;
            dealDamage(fighter, t, Math.max(6, fighter.stat('damage') * 0.45), t.chest.x, t.chest.y, 0, 0, false, 'spit', 'CUỐN CHẶT!', 'torso', false);
          }
        }
        return;
      }

      d._paraGrabCd = Math.max(0, (d._paraGrabCd || 0) - dt);
      if (d._paraGrabCd <= 0) {
        const opp = all
          .filter(o => o !== fighter && !o.dead && !Registry.isFriendly(fighter, o) && !isGodLike(o))
          .sort((a, b) => dist(fighter.hip.x, fighter.hip.y, a.hip.x, a.hip.y) - dist(fighter.hip.x, fighter.hip.y, b.hip.x, b.hip.y))[0];
        if (opp && dist(fighter.hip.x, fighter.hip.y, opp.hip.x, opp.hip.y) < 270) {
          d._paraGrabTarget = opp;
          d._paraGrabTimer = 1.65;
          d._paraGrabTick = 0.1;
          playSFX('spit');
          spawnPopup(opp.head.x, opp.head.y - 28, '🦠 TAY NHỚP CUỐN CHẶT!', '#a3e635', 14);
        }
      }
    },
    onDrawFighter(ctx, f) {
      if (!f.dead && f.isInvisible && f.isInvisible()) ctx.globalAlpha *= 0.14;
      if (!f.skills.has('parasite') || f.voidDead || f.pixelTimer > 0) return;
      const d = f.pluginData, s = f.scale, eaten = f.eatenParts || {};

      if (!d._paraFull) {
        // Vẽ sinh vật nhớp nháp bám sau vai/lưng vật chủ + lan dần theo số lần (0..6)
        const bx = f.chest.x - f.facing * 12 * s;
        const by = f.chest.y - 10 * s;
        const sz = (9 + (d._paraStacks || 0) * 1.6) * s;
        ctx.save();
        ctx.fillStyle = '#3f6212';
        ctx.strokeStyle = '#a3e635';
        ctx.lineWidth = 2 * s;
        ctx.beginPath();
        ctx.arc(bx, by, sz, 0, 6.283);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#fef08a';
        ctx.beginPath();
        ctx.arc(bx + f.facing * 3 * s, by - 2 * s, 2.5 * s, 0, 6.283);
        ctx.arc(bx - f.facing * 2 * s, by + 2 * s, 2 * s, 0, 6.283);
        ctx.fill();
        ctx.restore();
        return;
      }

      // Ngoại hình quái vật ký sinh toàn thân (7 lần)
      const seg = (a, b, w, col) => {
        ctx.strokeStyle = col;
        ctx.lineWidth = Math.max(3, w * s);
        ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
      };
      ctx.save();
      ctx.lineCap = 'round';
      if (!eaten.lLeg) { seg(f.hip, f.lKnee, 13, '#365314'); seg(f.lKnee, f.lFoot, 11, '#365314'); }
      if (!eaten.lArm) { seg(f.chest, f.lElbow, 12, '#365314'); seg(f.lElbow, f.lHand, 11, '#4d7c0f'); }
      if (!eaten.torso) {
        seg(f.hip, f.chest, 17, '#1a2e05');
        ctx.strokeStyle = '#a3e635';
        ctx.lineWidth = 2.2 * s;
        ctx.beginPath(); ctx.moveTo(f.hip.x, f.hip.y); ctx.lineTo(f.chest.x, f.chest.y); ctx.stroke();
      }
      if (!eaten.head) {
        seg(f.chest, f.head, 11, '#365314');
        ctx.fillStyle = '#1a2e05';
        ctx.strokeStyle = '#a3e635';
        ctx.lineWidth = 2.2 * s;
        ctx.beginPath(); ctx.arc(f.head.x, f.head.y, f.head.r * 1.15, 0, 6.283); ctx.fill(); ctx.stroke();
        // Nhiều mắt phát sáng & răng cưa
        ctx.fillStyle = '#bef264';
        ctx.beginPath();
        ctx.arc(f.head.x + f.facing * 5 * s, f.head.y - 3 * s, 3 * s, 0, 6.283);
        ctx.arc(f.head.x + f.facing * 8 * s, f.head.y + 3 * s, 2.2 * s, 0, 6.283);
        ctx.fill();
      }
      if (!eaten.rLeg) { seg(f.hip, f.rKnee, 13, '#365314'); seg(f.rKnee, f.rFoot, 11, '#365314'); }
      if (!eaten.rArm) { seg(f.chest, f.rElbow, 12, '#4d7c0f'); seg(f.rElbow, f.rHand, 11, '#65a30d'); }

      // Bàn tay nhớp nháp phóng ra cuốn chặt con mồi
      if (d._paraGrabTarget && !d._paraGrabTarget.dead) {
        const t = d._paraGrabTarget;
        ctx.strokeStyle = '#65a30d';
        ctx.lineWidth = 9 * s;
        ctx.beginPath();
        ctx.moveTo(f.chest.x, f.chest.y);
        ctx.quadraticCurveTo((f.chest.x + t.chest.x) * 0.5, (f.chest.y + t.chest.y) * 0.5 - 24, t.chest.x, t.chest.y);
        ctx.stroke();
        ctx.strokeStyle = '#bef264';
        ctx.lineWidth = 3 * s;
        ctx.beginPath();
        ctx.arc(t.chest.x, t.chest.y, 22 * t.scale, 0, 6.283);
        ctx.stroke();
      }
      ctx.restore();

      f.drawArmor(ctx);
      if (!f.bloodGodActive && f.weaponId !== 'none' && f.canUse('rArm') && !eaten.rArm) f.drawWeapon(ctx);
    },
    getHUDTags(f) {
      if (!f.skills.has('parasite')) return '';
      return f.pluginData._paraFull ? ' 🦠★' : ` 🦠(${f.pluginData._paraStacks || 0}/7)`;
    },
  });
})();