'use strict';

(() => {
  const wraps = [];

  Registry.registerModule({
    id: 'mummyWrapDebuffModule',
    onCalcStat(f, key, val) {
      if (f && f.pluginData && (f.pluginData._mummySlow || 0) > 0 && key === 'speed') {
        return Math.max(0.2, val * 0.40);
      }
      return val;
    },
    onUpdatePassive(f, all, dt) {
      if ((f.pluginData._mummySlow || 0) > 0) {
        f.pluginData._mummySlow = Math.max(0, f.pluginData._mummySlow - dt);
        if (f.burnTimer > 0) f.pluginData._mummySlow = 0; // Lửa đốt đứt băng quấn!
      }
    },
    onDrawFighter(ctx, f) {
      if (!f.dead && f.isInvisible && f.isInvisible()) ctx.globalAlpha *= 0.14;
      if (f.dead || f.voidDead || (f.pluginData._mummySlow || 0) <= 0) return;
      ctx.save();
      ctx.strokeStyle = '#fef3c7'; ctx.lineWidth = 3.5 * f.scale;
      for (let k = -1; k <= 1; k++) {
        ctx.beginPath();
        ctx.ellipse(f.chest.x, f.chest.y + k * 9 * f.scale, 15 * f.scale, 4 * f.scale, k * 0.2, 0, 6.283);
        ctx.stroke();
      }
      ctx.restore();
    },
  });

  Registry.registerSkill({
    id: 'mummy',
    name: 'Xác Ướp',
    cat: 'basic',
    group: 'transform',
    mp: 0,
    cd: 999,
    passive: true,
    getPowerScore(cfg) { return cfg.skills.includes('mummy') ? 1900 : 0; },
    onStartMatch() { wraps.length = 0; },
    onInitFighter(f) {
      f.pluginData._mummyRevived = false;
      f.pluginData._mummyWaiting = false;
      f.pluginData._mummyWaitTimer = 0;
      f.pluginData._mummyWrapCd = rand(2.5, 4.5);
    },
    isWaitingRevive(f) {
      return !!(f && f.pluginData && f.pluginData._mummyWaiting);
    },
    onDeath(victim) {
      if (victim.skills.has('mummy') && !victim.pluginData._mummyRevived && !victim.voidDead && victim.burnTimer <= 0) {
        victim.pluginData._mummyWaiting = true;
        victim.pluginData._mummyWaitTimer = 2.0;
        spawnPopup(victim.head.x, victim.head.y - 28, '🏺 TÁI SINH CÁT (2s)...', '#fde68a', 15);
        return true;
      }
      return false;
    },
    onIncomingDamage(atk, def, ctx) {
      if (ctx.phase !== 'scale' || !def || !def.skills || !def.skills.has('mummy')) return false;
      if (ctx.sfx === 'flame' || (atk && atk.weaponId === 'flamethrower')) {
        ctx.dmg *= 2.0;
        if (!ctx.isDot) spawnPopup(def.head.x, def.head.y - 24, '🔥 BẮT LỬA ×2!', '#fb923c', 13);
      } else if (ctx.isPhysical && !ctx.isDot) {
        ctx.dmg *= 0.70;
      }
      return false;
    },
    onUpdatePassive(f, all, dt) {
      if (!f.skills.has('mummy')) return;
      const d = f.pluginData;
      if (d._mummyWaiting && f.dead) {
        d._mummyWaitTimer -= dt;
        if (Math.random() < 0.35) spawnParts(f.hip.x + rand(-20, 20), f.hip.y, '#fde68a', 1, 3, 14, 2.8);
        if (d._mummyWaitTimer <= 0) {
          d._mummyWaiting = false;
          d._mummyRevived = true;
          f.dead = false; f.stun = 0; f.state = 'RUN';
          f.pixelTimer = 0; f.pixelHp = 0;
          f.freezeTimer = 0; f.netTimer = 0; f.vineTimer = 0;
          f.webSnaredTimer = 0; f.pinnedWallTimer = 0; f.absoluteStunTimer = 0;
          if (f.inCocoon) { f.inCocoon.life = 0; f.inCocoon = null; }
          if (f.inIronMaiden) { f.inIronMaiden.life = 0; f.inIronMaiden = null; }
          for (const p of Object.values(f.parts)) { p.hp = Math.round(p.max * 0.45); p.broken = false; }
          f.hp = Math.max(1, Math.round(f.totalHp()));
          f.displayHp = f.hp;
          spawnRing(f.hip.x, f.hip.y, '#fde047', 120, 8);
          spawnPopup(f.head.x, f.head.y - 32, '🏺 XÁC ƯỚP SỐNG DẬY!', '#fef08a', 17);
          playSFX('demon');
          if (koTimer > 0 && fighters.some(o => o !== f && !o.dead && !Registry.isFriendly(f, o))) {
            koTimer = 0; winnerText = '';
          }
        }
        return;
      }
      if (f.dead || koTimer > 0 || winnerText !== '' || f.stun > 0 || f.absoluteStunTimer > 0) return;
      d._mummyWrapCd -= dt;
      if (d._mummyWrapCd <= 0) {
        const opp = f.pickTarget(all);
        if (opp && !opp.dead && !isGodLike(opp) && dist(f.hip.x, f.hip.y, opp.hip.x, opp.hip.y) < 380) {
          d._mummyWrapCd = 6.5;
          const a = Math.atan2(opp.chest.y - f.rHand.y, opp.chest.x - f.rHand.x);
          wraps.push({ owner: f, x: f.rHand.x, y: f.rHand.y, vx: Math.cos(a) * 18, vy: Math.sin(a) * 18, life: 1.4 });
          playSFX('web');
          spawnPopup(f.head.x, f.head.y - 26, 'BĂNG QUẤN!', '#fef3c7', 13);
        }
      }
    },
    onUpdateWorld(dt) {
      for (let i = wraps.length - 1; i >= 0; i--) {
        const w = wraps[i];
        w.life -= dt; w.x += w.vx; w.y += w.vy;
        let hit = false;
        for (const f of fighters) {
          if (f === w.owner || f.dead || Registry.isFriendly(w.owner, f)) continue;
          if (dist(w.x, w.y, f.chest.x, f.chest.y) < 30 * f.scale) {
            hit = true;
            if (!isGodLike(f)) f.pluginData._mummySlow = 2.6;
            dealDamage(w.owner, f, Math.max(6, w.owner.stat('damage') * 0.6), w.x, w.y, 0, -1, false, 'hit', 'QUẤN BĂNG!', 'torso', false);
            break;
          }
        }
        if (hit || w.life <= 0 || w.x < WALL_L || w.x > WALL_R) wraps.splice(i, 1);
      }
    },
    onDrawWorld(ctx) {
      for (const w of wraps) {
        ctx.save(); ctx.strokeStyle = '#fef3c7'; ctx.lineWidth = 5;
        ctx.beginPath(); ctx.moveTo(w.x - w.vx * 1.4, w.y - w.vy * 1.4); ctx.lineTo(w.x, w.y); ctx.stroke();
        ctx.restore();
      }
    },
    onDrawFighter(ctx, f) {
      if (!f.dead && f.isInvisible && f.isInvisible()) ctx.globalAlpha *= 0.14;
      if (!f.skills.has('mummy') || f.voidDead || f.pixelTimer > 0) return;
      const s = f.scale, fl = f.facing, eaten = f.eatenParts || {};

      const wrapBone = (a, b, w) => {
        const dx = b.x - a.x, dy = b.y - a.y, len = Math.hypot(dx, dy) || 1;
        const nx = -dy / len, ny = dx / len;
        // Nền vải băng màu kem tối
        ctx.strokeStyle = '#d6d3d1';
        ctx.lineWidth = Math.max(2, w * s);
        ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
        // Các vòng băng quấn chéo ngang xương (không dùng nét đứt dọc!)
        ctx.strokeStyle = '#78716c';
        ctx.lineWidth = Math.max(1, 1.3 * s);
        const step = Math.max(5 * s, 6);
        for (let d = 3 * s; d < len - 2 * s; d += step) {
          const px = a.x + (dx / len) * d, py = a.y + (dy / len) * d;
          const hw = w * 0.48 * s;
          ctx.beginPath();
          ctx.moveTo(px - nx * hw - (dx / len) * 1.4 * s, py - ny * hw - (dy / len) * 1.4 * s);
          ctx.lineTo(px + nx * hw + (dx / len) * 1.4 * s, py + ny * hw + (dy / len) * 1.4 * s);
          ctx.stroke();
        }
      };

      ctx.save(); ctx.lineCap = 'round';
      // Dải băng rách bay phía sau lưng
      if (!eaten.torso) {
        ctx.strokeStyle = '#e7e5e4'; ctx.lineWidth = 3.5 * s;
        const wag = Math.sin(simTime * 8 + f.id) * 6 * s;
        ctx.beginPath();
        ctx.moveTo(f.chest.x - fl * 5 * s, f.chest.y + 4 * s);
        ctx.quadraticCurveTo(f.chest.x - fl * 18 * s, f.chest.y + 10 * s + wag, f.chest.x - fl * 28 * s, f.chest.y + 18 * s - wag * 0.5);
        ctx.stroke();
      }
      if (!eaten.lLeg) { wrapBone(f.hip, f.lKnee, 10); wrapBone(f.lKnee, f.lFoot, 9); }
      if (!eaten.lArm) { wrapBone(f.chest, f.lElbow, 9); wrapBone(f.lElbow, f.lHand, 8); }
      if (!eaten.torso) wrapBone(f.hip, f.chest, 14);
      if (!eaten.rLeg) { wrapBone(f.hip, f.rKnee, 10.5); wrapBone(f.rKnee, f.rFoot, 9.5); }
      if (!eaten.rArm) { wrapBone(f.chest, f.rElbow, 9.5); wrapBone(f.rElbow, f.rHand, 8.5); }
      if (!eaten.head) {
        const ha = Math.atan2(f.head.y - f.chest.y, f.head.x - f.chest.x) + Math.PI / 2;
        ctx.save(); ctx.translate(f.head.x, f.head.y); ctx.rotate(ha);
        const r = f.head.r * 1.04;
        ctx.fillStyle = '#e7e5e4'; ctx.strokeStyle = '#78716c'; ctx.lineWidth = 1.4 * s;
        ctx.beginPath(); ctx.arc(0, 0, r, 0, 6.283); ctx.fill(); ctx.stroke();
        // Khe mặt tối & 2 mắt xanh ngọc Ai Cập phát sáng
        ctx.fillStyle = '#1c1917';
        ctx.beginPath(); ctx.roundRect(fl * 1 * s - 4 * s, -2.5 * s, 9 * s, 5.5 * s, 2 * s); ctx.fill();
        // Nếp băng quấn ngang trên trán & cằm
        ctx.strokeStyle = '#a8a29e'; ctx.lineWidth = 1.3 * s;
        ctx.beginPath();
        ctx.moveTo(-r * 0.9, -5 * s); ctx.lineTo(r * 0.9, -3.5 * s);
        ctx.moveTo(-r * 0.85, 5.5 * s); ctx.lineTo(r * 0.85, 4 * s);
        ctx.stroke();
        if (!f.dead) {
          ctx.fillStyle = '#22d3ee'; setGlow(ctx, '#22d3ee', 10);
          ctx.beginPath(); ctx.arc(fl * 4.5 * s, 0.2 * s, 2.2 * s, 0, 6.283); ctx.fill();
        }
        ctx.restore();
      }
      ctx.restore();
    },
    getHUDTags(f) { return f.skills.has('mummy') ? ' 🏺' : ''; },
  });
})();
