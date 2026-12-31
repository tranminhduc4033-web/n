'use strict';

(() => {
  const rocks = [];

  Registry.registerSkill({
    id: 'caveman',
    name: 'Người Tiền Sử',
    cat: 'basic',
    group: 'transform',
    mp: 0,
    cd: 999,
    passive: true,
    getPowerScore(cfg) { return cfg.skills.includes('caveman') ? 1600 : 0; },
    onStartMatch() { rocks.length = 0; },
    onInitFighter(f) {
      f.pluginData._caveRockCd = rand(2.5, 5.0);
      if (f.weaponId === 'none' && WMAP.cavemanClub) f.weaponId = 'cavemanClub';
    },
    onCalcStat(f, key, val) {
      if (key === 'damage') return val * 1.28;
      if (key === 'defense') return val * 1.35;
      if (key === 'kbResist') return Math.min(99, val + 20);
      if (key === 'speed' && f.burnTimer > 0) return val * 1.28; // Bỏng lửa chạy thục mạng
      return val;
    },
    onUpdatePassive(f, all, dt) {
      if (!f.skills.has('caveman') || f.dead || koTimer > 0 || winnerText !== '') return;
      if (f.stun > 0 || f.absoluteStunTimer > 0) return;
      const d = f.pluginData;
      d._caveRockCd -= dt;
      if (d._caveRockCd <= 0) {
        const opp = f.pickTarget(all);
        if (opp && !opp.dead) {
          const dd = dist(f.hip.x, f.hip.y, opp.hip.x, opp.hip.y);
          if (dd > 110 && dd < 480) {
            d._caveRockCd = rand(5.5, 8.0);
            const a = Math.atan2(opp.chest.y - f.rHand.y - 38, opp.chest.x - f.rHand.x);
            rocks.push({ owner: f, x: f.rHand.x, y: f.rHand.y - 8, vx: Math.cos(a) * 15, vy: Math.sin(a) * 15 - 3, life: 2.2, rot: 0, dmg: Math.max(12, f.stat('damage') * 1.1) });
            playSFX('hit', 0.8);
            spawnPopup(f.head.x, f.head.y - 26, '🪨 NÉM ĐÁ!', '#fde68a', 13);
          }
        }
      }
    },
    onHit(atk, def, dmg, info) {
      if (!atk || !atk.skills || !atk.skills.has('caveman') || atk.dead || info.isDot) return;
      if (info.crit) {
        atk.healHp(atk.totalMaxHp() * 0.08, false);
        spawnParts(atk.chest.x, atk.chest.y, '#4ade80', 5, 3, 14, 2.5);
      }
    },
    onUpdateWorld(dt, grav) {
      for (let i = rocks.length - 1; i >= 0; i--) {
        const r = rocks[i];
        r.life -= dt;
        r.vy += (isGravityRoom ? 0.04 : grav * 0.45);
        r.x += r.vx; r.y += r.vy; r.rot += 0.25;
        let hit = false;
        for (const f of fighters) {
          if (f === r.owner || f.dead || Registry.isFriendly(r.owner, f)) continue;
          if (dist(r.x, r.y, f.chest.x, f.chest.y) < 28 * f.scale || dist(r.x, r.y, f.head.x, f.head.y) < f.head.r + 12) {
            hit = true;
            dealDamage(r.owner, f, r.dmg, r.x, r.y, Math.sign(r.vx) * 10, -5, true, 'pan', 'UỲNH!', 'head', true);
            break;
          }
        }
        if (hit || r.life <= 0 || r.y > getSurf(r.x, r.y) - 6) {
          if (!hit) spawnParts(r.x, r.y, '#94a3b8', 6, 4, 12, 2.5);
          rocks.splice(i, 1);
        }
      }
    },
    onDrawWorld(ctx) {
      for (const r of rocks) {
        ctx.save(); ctx.translate(r.x, r.y); ctx.rotate(r.rot);
        ctx.fillStyle = '#64748b'; ctx.strokeStyle = '#1e293b'; ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(-9, -4); ctx.lineTo(-2, -9); ctx.lineTo(8, -5); ctx.lineTo(9, 4); ctx.lineTo(0, 9); ctx.lineTo(-8, 5);
        ctx.closePath(); ctx.fill(); ctx.stroke();
        ctx.restore();
      }
    },
    onDrawFighter(ctx, f) {
      if (!f.dead && f.isInvisible && f.isInvisible()) ctx.globalAlpha *= 0.14;
      if (!f.skills.has('caveman') || f.voidDead || f.pixelTimer > 0) return;
      const s = f.scale, eaten = f.eatenParts || {};
      ctx.save();
      // Khố da hổ bám chặt dọc giữa thân (đối xứng, không lệch khi né/ngã)
      if (!eaten.torso) {
        const mx = (f.hip.x + f.chest.x) * 0.5, my = (f.hip.y + f.chest.y) * 0.5;
        const ang = Math.atan2(f.chest.y - f.hip.y, f.chest.x - f.hip.x) + Math.PI / 2;
        ctx.save();
        ctx.translate(mx, my);
        ctx.rotate(ang);
        ctx.fillStyle = '#ea580c';
        ctx.strokeStyle = '#451a03';
        ctx.lineWidth = 1.5 * s;
        ctx.beginPath();
        // Dây vai chéo + thân áo xuống ngang đùi
        ctx.moveTo(-7.5 * s, -15 * s);
        ctx.lineTo(-1 * s, -15 * s);
        ctx.lineTo(7.5 * s, -3 * s);
        ctx.lineTo(8.5 * s, 20 * s);
        ctx.lineTo(3 * s, 16 * s);
        ctx.lineTo(-2 * s, 21 * s);
        ctx.lineTo(-8.5 * s, 17 * s);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        // Đốm da hổ
        ctx.fillStyle = '#451a03';
        for (const [dx, dy] of [[-4, -8], [-1, 1], [3, 6], [-4, 10], [4, 13]]) {
          ctx.beginPath(); ctx.ellipse(dx * s, dy * s, 2.0 * s, 1.4 * s, 0.35, 0, 6.283); ctx.fill();
        }
        ctx.restore();
      }
      // Tóc xù & mảnh xương cài chéo xoay đúng theo góc đầu
      if (!eaten.head) {
        const ha = Math.atan2(f.head.y - f.chest.y, f.head.x - f.chest.x) + Math.PI / 2;
        ctx.save();
        ctx.translate(f.head.x, f.head.y);
        ctx.rotate(ha);
        ctx.fillStyle = '#291205';
        for (let k = -2; k <= 2; k++) {
          ctx.beginPath();
          ctx.arc(k * 4.2 * s, -f.head.r * 0.78 + Math.abs(k) * 1.4 * s, 4.8 * s, 0, 6.283);
          ctx.fill();
        }
        // Khúc xương cài ngang tóc (có 2 đầu tròn đặc trưng)
        ctx.save();
        ctx.translate(0, -f.head.r * 0.92);
        ctx.rotate(-0.18 * f.facing);
        ctx.fillStyle = '#fef9c3';
        ctx.strokeStyle = '#78350f';
        ctx.lineWidth = 1.2 * s;
        ctx.fillRect(-10 * s, -2 * s, 20 * s, 4 * s);
        ctx.beginPath();
        ctx.arc(-10.5 * s, -2 * s, 2.4 * s, 0, 6.283);
        ctx.arc(-10.5 * s, 2 * s, 2.4 * s, 0, 6.283);
        ctx.arc(10.5 * s, -2 * s, 2.4 * s, 0, 6.283);
        ctx.arc(10.5 * s, 2 * s, 2.4 * s, 0, 6.283);
        ctx.fill();
        ctx.restore();
        ctx.restore();
      }
      ctx.restore();
    },
    getHUDTags(f) { return f.skills.has('caveman') ? ' 🦴' : ''; },
  });
})();