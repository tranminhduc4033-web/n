'use strict';

// ================================================================
// SKILL: TUNG TUNG TUNG SAHUR (1 lần/trận, ngất 5s + gãy chi)
// ================================================================
(() => {
  let active = null;
  let triggered = false;
  let spawnDelay = 7;

  function breakOneLimbSafe(target) {
    const limbs = ['lArm', 'rArm', 'lLeg', 'rLeg'].filter(k => !target.parts[k].broken);
    if (limbs.length > 0) {
      const pk = limbs[Math.floor(Math.random() * limbs.length)];
      target.parts[pk].hp = 0;
      target.parts[pk].broken = true;
      target.hp = Math.max(1, Math.round(target.totalHp()));
      return pk;
    }
    const vitals = ['torso', 'head'].filter(k => !target.parts[k].broken);
    if (vitals.length > 0) {
      const pk = vitals[Math.floor(Math.random() * vitals.length)];
      target.parts[pk].broken = true;
      target.parts[pk].hp = Math.max(1, target.parts[pk].hp);
      return pk;
    }
    return 'lArm';
  }

  Registry.registerSkill({
    id: 'tungSahur',
    name: 'TUNG TUNG TUNG SAHUR',
    cat: 'evolution',
    mp: 0,
    cd: 999,
    passive: true,
    getPowerScore(cfg) {
      return cfg.skills.includes('tungSahur') ? 40 : 0;
    },
    onStartMatch() {
      active = null;
      triggered = false;
      spawnDelay = rand(5, 11);
    },
    onUpdateWorld(dt) {
      if (koTimer > 0 || winnerText !== '') return;
      if (!triggered) {
        if (fighters.some(f => f.skills.has('tungSahur') && !f.dead)) {
          spawnDelay -= dt;
          if (spawnDelay <= 0) {
            triggered = true;
            const dir = Math.random() < 0.5 ? 1 : -1;
            active = { x: dir === 1 ? WALL_L - 100 : WALL_R + 100, y: FLOOR - 84, dir, swing: 0, step: 0, hitSet: new Set() };
            playSFX('horn');
            spawnPopup(W / 2, CEIL + 86, '🪵 TUNG TUNG TUNG SAHUR!!', '#fde047', 26);
          }
        }
        return;
      }
      if (!active) return;
      active.x += active.dir * 5.2;
      active.step += dt * 11;
      active.swing = Math.max(0, active.swing - dt * 3.5);

      for (const f of fighters) {
        if (f.dead || active.hitSet.has(f.id)) continue;
        if (Math.abs(f.hip.x - active.x) < 68) {
          active.hitSet.add(f.id);
          active.swing = 1.0;
          f.absoluteStunTimer = Math.max(f.absoluteStunTimer, 5.0);
          f.stun = Math.max(f.stun, 5.0);
          const brokenPart = breakOneLimbSafe(f);
          for (const n of f.nodes) addV(n, active.dir * 14, -7);
          playSFX('pan');
          shake = Math.max(shake, 16);
          spawnRing(f.head.x, f.head.y, '#fde047', 95, 7);
          spawnPopup(f.head.x, f.head.y - 34, `TUNG! NGẤT 5s + GÃY ${PART_LABELS[brokenPart].toUpperCase()}!`, '#fef08a', 15);
        }
      }
      if (active.x < WALL_L - 180 || active.x > WALL_R + 180) active = null;
    },
    onDrawWorld(ctx) {
      if (!active) return;
      ctx.save();
      ctx.translate(active.x, active.y);
      if (active.dir === -1) ctx.scale(-1, 1);
      const bob = Math.abs(Math.sin(active.step)) * 6;
      const st = Math.sin(active.step) * 14;

      // Bóng dưới sàn
      ctx.fillStyle = 'rgba(0,0,0,.35)';
      ctx.beginPath(); ctx.ellipse(0, 82, 34, 7, 0, 0, 6.283); ctx.fill();

      // Tay trái gầy phía sau
      ctx.strokeStyle = '#9a4f1b'; ctx.lineWidth = 6.5; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(-18, -6 - bob); ctx.lineTo(-26, 20 - bob); ctx.stroke();

      // Chân gỗ gầy + bàn chân dài chuẩn ảnh gốc
      for (const sd of [-1, 1]) {
        const fx = sd * 11 + sd * st;
        ctx.strokeStyle = sd === -1 ? '#854214' : '#a85820';
        ctx.lineWidth = 6.5;
        ctx.beginPath();
        ctx.moveTo(sd * 9, 34);
        ctx.lineTo(fx, 60);
        ctx.lineTo(fx + 2, 80);
        ctx.stroke();
        // Bàn chân
        ctx.fillStyle = sd === -1 ? '#854214' : '#b86327';
        ctx.strokeStyle = '#3b1806'; ctx.lineWidth = 1.6;
        ctx.beginPath(); ctx.ellipse(fx + 8, 81, 11, 4.5, 0, 0, 6.283); ctx.fill(); ctx.stroke();
      }

      // Thân khúc gỗ hình trụ đứng có đổ bóng 3D
      const wg = ctx.createLinearGradient(-24, 0, 24, 0);
      wg.addColorStop(0, '#facc85');
      wg.addColorStop(0.35, '#c9742b');
      wg.addColorStop(1, '#71320b');
      ctx.fillStyle = wg;
      ctx.strokeStyle = '#3b1806';
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.roundRect(-22, -74 - bob, 44, 112, [20, 20, 12, 12]);
      ctx.fill();
      ctx.stroke();

      // Đỉnh đầu sáng gỗ
      ctx.fillStyle = '#fde68a';
      ctx.beginPath(); ctx.ellipse(0, -68 - bob, 16, 5.5, 0, 0, 6.283); ctx.fill();

      // Mắt to lồi + quầng mắt + lông mày dày đen
      for (const [ex, er] of [[-6, 8.5], [10, 8.5]]) {
        ctx.fillStyle = '#5c2808';
        ctx.beginPath(); ctx.arc(ex, -46 - bob, er + 2.5, 0, 6.283); ctx.fill();
        ctx.fillStyle = '#fffbeb';
        ctx.beginPath(); ctx.arc(ex, -46 - bob, er, 0, 6.283); ctx.fill();
        ctx.fillStyle = '#1c1008';
        ctx.beginPath(); ctx.arc(ex + 1.8, -46 - bob, 4.5, 0, 6.283); ctx.fill();
        ctx.fillStyle = '#ffffff';
        ctx.beginPath(); ctx.arc(ex + 3, -48 - bob, 1.6, 0, 6.283); ctx.fill();
      }
      // Lông mày đậm
      ctx.strokeStyle = '#291205'; ctx.lineWidth = 4.2;
      ctx.beginPath();
      ctx.moveTo(-15, -57 - bob); ctx.quadraticCurveTo(-6, -61 - bob, 1, -56 - bob);
      ctx.moveTo(4, -56 - bob); ctx.quadraticCurveTo(11, -61 - bob, 19, -56 - bob);
      ctx.stroke();

      // Mũi dài đặc trưng
      ctx.fillStyle = '#b86327'; ctx.strokeStyle = '#451a03'; ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(2, -46 - bob); ctx.lineTo(8, -32 - bob); ctx.lineTo(-1, -31 - bob);
      ctx.closePath(); ctx.fill(); ctx.stroke();

      // Miệng cười rộng creepy
      ctx.fillStyle = '#fef3c7'; ctx.strokeStyle = '#3b1806'; ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(-9, -25 - bob); ctx.quadraticCurveTo(3, -15 - bob, 15, -25 - bob);
      ctx.quadraticCurveTo(3, -21 - bob, -9, -25 - bob);
      ctx.fill(); ctx.stroke();

      // Tay phải + chày bóng chày gỗ thuôn đầu to đầu nhỏ
      ctx.save();
      ctx.translate(16, -2 - bob);
      ctx.rotate(-0.65 + active.swing * 2.15);
      ctx.strokeStyle = '#b86327'; ctx.lineWidth = 6.5;
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(14, 14); ctx.stroke();
      const bg = ctx.createLinearGradient(14, 14, 14, 82);
      bg.addColorStop(0, '#a85820'); bg.addColorStop(1, '#f59e0b');
      ctx.fillStyle = bg; ctx.strokeStyle = '#3b1806'; ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(11, 10); ctx.lineTo(17, 10); ctx.lineTo(23, 76);
      ctx.quadraticCurveTo(14, 84, 5, 76);
      ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.restore();

      ctx.restore();
    },
  });
})();