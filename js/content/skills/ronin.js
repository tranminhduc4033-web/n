'use strict';

(() => {
  const slashLines = [];

  Registry.registerSkill({
    id: 'ronin',
    name: 'Kiếm Khách Iaido',
    cat: 'advanced',
    group: 'martial',
    mp: 0,
    cd: 999,
    passive: true,
    getPowerScore(cfg) { return cfg.skills.includes('ronin') ? 2400 : 0; },
    onStartMatch() { slashLines.length = 0; },
    onInitFighter(f) {
      f.pluginData._roninCd = rand(2.5, 4.0);
      f.pluginData._roninWindup = 0;
      if (f.weaponId === 'none' && WMAP.longSword) f.weaponId = 'longSword';
    },
    onCalcStat(f, key, val) {
      if (key === 'critRate') return Math.min(100, val + 20);
      if (key === 'speed') return val * 1.15;
      return val;
    },
    onUpdatePassive(f, all, dt) {
      if (!f.skills.has('ronin') || f.dead || koTimer > 0 || winnerText !== '') return;
      if (f.stun > 0 || f.absoluteStunTimer > 0) { f.pluginData._roninWindup = 0; return; }
      const d = f.pluginData;
      if ((d._roninWindup || 0) > 0) {
        d._roninWindup -= dt;
        if (d._roninWindup <= 0) {
          // Lướt rút kiếm Iaido xuyên qua hàng địch!
          const sx = f.hip.x, sy = f.chest.y;
          const distDash = 310;
          const ex = clamp(sx + f.facing * distDash, WALL_L + 40, WALL_R - 40);
          for (let k = 0; k < 4; k++) f.pushAfterimage(0.5 - k * 0.1);
          f.shiftPosition(ex - sx, 0);
          slashLines.push({ x1: sx, y1: sy, x2: ex, y2: sy, life: 0.42, maxLife: 0.42 });
          playSFX('slashCrit');
          shake = Math.max(shake, 10);
          spawnPopup(ex, f.head.y - 34, '⛩️ NHẤT KIẾM!', '#f8fafc', 17);
          for (const o of all) {
            if (o === f || o.dead || Registry.isFriendly(f, o)) continue;
            if (distToSeg(o.chest.x, o.chest.y, sx, sy, ex, sy) < 58 * o.scale) {
              if (dealDamage(f, o, f.stat('damage') * 1.95, o.chest.x, o.chest.y, f.facing * 12, -4, true, 'slashCrit', 'RÚT KIẾM!', 'torso', true, true, false, true) && !o.dead && !isGodLike(o)) { o.bleedTimer = Math.max(o.bleedTimer, 3.0); o.bleedOwner = f; }
            }
          }
          d._roninCd = 4.8;
        }
        return;
      }
      d._roninCd -= dt;
      if (d._roninCd <= 0) {
        const opp = f.pickTarget(all);
        if (opp && !opp.dead) {
          const dd = dist(f.hip.x, f.hip.y, opp.hip.x, opp.hip.y);
          if (dd > 110 && dd < 420) {
            f.facing = opp.hip.x >= f.hip.x ? 1 : -1;
            d._roninWindup = 0.65;
            spawnSparks(f.rHand.x, f.rHand.y, f.facing, -0.3, '#f8fafc', 6, 5);
            spawnPopup(f.head.x, f.head.y - 26, 'TỤ KIẾM...', '#cbd5e1', 12);
          }
        }
      }
    },
    onUpdateAI(f) {
      if (f.skills.has('ronin') && (f.pluginData._roninWindup || 0) > 0 && !f.dead && koTimer <= 0 && !winnerText) {
        f.commitMode = 'HOLD';
        return true;
      }
      return false;
    },
    onUpdateWorld(dt) {
      for (let i = slashLines.length - 1; i >= 0; i--) {
        slashLines[i].life -= dt;
        if (slashLines[i].life <= 0) slashLines.splice(i, 1);
      }
    },
    onDrawWorld(ctx) {
      for (const sl of slashLines) {
        const a = clamp(sl.life / sl.maxLife, 0, 1);
        ctx.save(); ctx.globalAlpha = a;
        setGlow(ctx, '#e2e8f0', 18);
        ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 10 * a; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(sl.x1, sl.y1); ctx.lineTo(sl.x2, sl.y2); ctx.stroke();
        ctx.strokeStyle = '#f43f5e'; ctx.lineWidth = 3 * a; ctx.stroke();
        ctx.restore();
      }
    },
    onDrawFighter(ctx, f) {
      if (!f.dead && f.isInvisible && f.isInvisible()) ctx.globalAlpha *= 0.14;
      if (!f.skills.has('ronin') || f.voidDead || f.pixelTimer > 0) return;
      const s = f.scale, fl = f.facing, eaten = f.eatenParts || {};
      ctx.save();
      // Áo haori kimono cổ chữ V + đai obi đỏ + vạt áo xòe nhẹ
      if (!eaten.torso) {
        const mx = (f.hip.x + f.chest.x) * 0.5, my = (f.hip.y + f.chest.y) * 0.5;
        ctx.save(); ctx.translate(mx, my);
        ctx.rotate(Math.atan2(f.chest.y - f.hip.y, f.chest.x - f.hip.x) + Math.PI / 2);
        // Thân áo
        ctx.fillStyle = '#0f172a'; ctx.strokeStyle = '#334155'; ctx.lineWidth = 1.4 * s;
        ctx.beginPath();
        ctx.moveTo(-7.5 * s, -15 * s);
        ctx.lineTo(7.5 * s, -15 * s);
        ctx.lineTo(6.8 * s, 2 * s);
        ctx.lineTo(11 * s, 22 * s);
        ctx.lineTo(-11 * s, 22 * s);
        ctx.lineTo(-6.8 * s, 2 * s);
        ctx.closePath(); ctx.fill(); ctx.stroke();
        // Cổ áo chữ V trắng
        ctx.strokeStyle = '#e2e8f0'; ctx.lineWidth = 1.8 * s;
        ctx.beginPath();
        ctx.moveTo(-4 * s, -14 * s); ctx.lineTo(fl * 2 * s, -3 * s); ctx.lineTo(5 * s, -14 * s);
        ctx.stroke();
        // Đai lưng Obi đỏ rực
        ctx.fillStyle = '#dc2626';
        ctx.fillRect(-7.5 * s, 1 * s, 15 * s, 5 * s);
        // Đường viền đỏ vạt trước
        ctx.strokeStyle = '#ef4444'; ctx.lineWidth = 1.4 * s;
        ctx.beginPath(); ctx.moveTo(fl * 2 * s, 6 * s); ctx.lineTo(fl * 4 * s, 22 * s); ctx.stroke();
        ctx.restore();
      }
      // Vẽ lại tay & vũ khí phía TRƯỚC áo haori để tay kiếm không bị che
      if (!eaten.rArm) {
        ctx.strokeStyle = f.hurtFlash > 0.25 ? '#fff' : f.color;
        ctx.lineWidth = Math.max(2, 8 * s); ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(f.chest.x, f.chest.y); ctx.lineTo(f.rElbow.x, f.rElbow.y); ctx.lineTo(f.rHand.x, f.rHand.y); ctx.stroke();
        if (f.weaponId !== 'none' && f.canUse('rArm')) f.drawWeapon(ctx);
      }
      // Nón lá tre có chóp & gân nan tre
      if (!eaten.head) {
        const ha = Math.atan2(f.head.y - f.chest.y, f.head.x - f.chest.x) + Math.PI / 2;
        ctx.save(); ctx.translate(f.head.x, f.head.y); ctx.rotate(ha);
        const ng = ctx.createLinearGradient(0, -f.head.r - 13 * s, 0, -f.head.r * 0.4);
        ng.addColorStop(0, '#f59e0b'); ng.addColorStop(1, '#b45309');
        ctx.fillStyle = ng; ctx.strokeStyle = '#fef08a'; ctx.lineWidth = 1.4 * s;
        ctx.beginPath();
        ctx.moveTo(-25 * s, -f.head.r * 0.42);
        ctx.quadraticCurveTo(0, -f.head.r - 15 * s, 25 * s, -f.head.r * 0.42);
        ctx.closePath(); ctx.fill(); ctx.stroke();
        // Nan tre dọc
        ctx.strokeStyle = 'rgba(120,53,15,.65)'; ctx.lineWidth = 1 * s;
        for (const ox of [-14, -6, 6, 14]) {
          ctx.beginPath(); ctx.moveTo(0, -f.head.r - 12 * s); ctx.lineTo(ox * s, -f.head.r * 0.44); ctx.stroke();
        }
        ctx.restore();
      }
      // Tia lóe trắng ở bao kiếm khi đang tụ Iaido
      if ((f.pluginData._roninWindup || 0) > 0 && !f.dead) {
        ctx.strokeStyle = '#ffffff'; setGlow(ctx, '#38bdf8', 16); ctx.lineWidth = 2.5;
        const hx = f.hip.x, hy = f.hip.y - 6 * s;
        ctx.beginPath();
        ctx.moveTo(hx - 14, hy); ctx.lineTo(hx + 14, hy);
        ctx.moveTo(hx, hy - 14); ctx.lineTo(hx, hy + 14);
        ctx.stroke();
      }
      ctx.restore();
    },
    getHUDTags(f) { return f.skills.has('ronin') ? ' ⛩️' : ''; },
  });
})();