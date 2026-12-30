'use strict';

(() => {
  const catapults = [];
  const boulders = [];

  Registry.registerSkill({
    id: 'catapult',
    name: 'Máy Bắn Đá',
    cat: 'advanced',
    group: 'tech',
    mp: 0,
    cd: 999,
    passive: true,
    getPowerScore(cfg) { return cfg.skills.includes('catapult') ? 2600 : 0; },
    onStartMatch() { catapults.length = 0; boulders.length = 0; },
    onInitFighter(f) { f.pluginData._catSpawned = false; },
    onUpdatePassive(f) {
      if (!f.skills.has('catapult') || f.dead || f.pluginData._catSpawned || koTimer > 0 || winnerText !== '') return;
      f.pluginData._catSpawned = true;
      const hp = Math.max(260, Math.round(f.totalMaxHp() * 0.8));
      const x = clamp(f.hip.x - f.facing * 95, WALL_L + 85, WALL_R - 85);
      catapults.push({
        owner: f, x, y: isGravityRoom ? f.hip.y : FLOOR - 44,
        facing: f.facing, hp, maxHp: hp,
        fireCd: 1.8, armAnim: 0, wheelRot: 0,
      });
      spawnPopup(x, (isGravityRoom ? f.hip.y : FLOOR - 44) - 52, '🪨 MÁY BẮN ĐÁ!', '#fde68a', 15);
    },
    onUpdateWorld(dt, grav) {
      for (let i = catapults.length - 1; i >= 0; i--) {
        const c = catapults[i];
        c.armAnim = Math.max(0, c.armAnim - dt * 1.4);
        if (c.hp <= 0 || !c.owner || c.owner.dead || koTimer > 0 || winnerText !== '') {
          if (c.hp <= 0) explodeAt(c.x, c.y, null, 95, 22, 12, '#d97706', true);
          catapults.splice(i, 1); continue;
        }
        // Nhận sát thương từ đạn địch
        for (let pi = projectiles.length - 1; pi >= 0; pi--) {
          const pr = projectiles[pi];
          if (pr.owner === c.owner || Registry.isFriendly(c.owner, pr.owner)) continue;
          if (dist(pr.x, pr.y, c.x, c.y) < 42 + pr.r) {
            c.hp -= (pr.dmg || 10);
            if (['rocket', 'fireball', 'meteor', 'dragonMeteor'].includes(pr.kind)) {
              explodeAt(pr.x, pr.y, pr.owner, 115, pr.dmg, 14, pr.color || '#f97316', true);
            }
            projectiles.splice(pi, 1);
            if (c.hp <= 0) break;
          }
        }
        if (c.hp <= 0) continue;

        const ens = fighters.filter(f => f !== c.owner && !f.dead && !Registry.isFriendly(c.owner, f));
        if (!ens.length) continue;
        ens.sort((a, b) => dist(c.x, c.y, a.hip.x, a.hip.y) - dist(c.x, c.y, b.hip.x, b.hip.y));
        const near = ens[0];
        const dx = near.hip.x - c.x;
        c.facing = dx >= 0 ? 1 : -1;

        // Kéo lùi chậm nếu địch lao tới sát
        if (Math.abs(dx) < 180) {
          const nx = clamp(c.x - c.facing * 1.2, WALL_L + 75, WALL_R - 75);
          c.wheelRot += (nx - c.x) * 0.08;
          c.x = nx;
        }

        c.fireCd -= dt;
        if (c.fireCd <= 0) {
          c.fireCd = 4.6;
          c.armAnim = 1.0;
          // Chọn cụm địch ở xa nhất/đông nhất để quăng đá
          const tgt = ens[Math.min(ens.length - 1, Math.floor(Math.random() * ens.length))];
          const tx = tgt.hip.x, ty = tgt.hip.y;
          const sx = c.x + c.facing * 10, sy = c.y - 42;
          const flightT = clamp(Math.abs(tx - sx) / 14, 24, 66); // số frame bay
          const g = isGravityRoom ? 0.06 : grav * 0.52;
          const vx = (tx - sx) / flightT;
          const vy = (ty - sy - 0.5 * g * flightT * flightT) / flightT;
          const flaming = c.owner.burnTimer > 0 || hazards.some(h => h.kind === 'firePuddle' && Math.abs(h.x - c.x) < 90);
          boulders.push({
            owner: c.owner, x: sx, y: sy, vx: clamp(vx, -20, 20), vy: clamp(vy, -24, -4),
            g, flaming, rot: 0, life: 3.5, dmg: Math.max(38, c.owner.stat('damage') * 2.5),
          });
          playSFX('explode');
          shake = Math.max(shake, 8);
          spawnPopup(sx, sy - 20, flaming ? '🔥 ĐÁ LỬA!' : '🪨 KHAI HỎA!', flaming ? '#fb923c' : '#fde68a', 15);
        }
      }

      // Cập nhật Tảng Đá
      for (let i = boulders.length - 1; i >= 0; i--) {
        const b = boulders[i];
        b.life -= dt;
        b.vy += b.g;
        b.x += b.vx; b.y += b.vy; b.rot += 0.16;
        if (b.flaming && Math.random() < 0.65) spawnParts(b.x, b.y, '#f97316', 1, 2.5, 14, 3.8);

        let boom = false;
        for (const f of fighters) {
          if (f === b.owner || f.dead || Registry.isFriendly(b.owner, f)) continue;
          if (dist(b.x, b.y, f.chest.x, f.chest.y) < 34 * f.scale) { boom = true; break; }
        }
        const sy = getSurf(b.x, b.y);
        if (boom || b.life <= 0 || (!isGravityRoom && b.y >= sy - 10) || b.x < WALL_L - 80 || b.x > WALL_R + 80) {
          explodeAt(b.x, Math.min(b.y, sy - 6), b.owner, 128, b.dmg, 20, b.flaming ? '#f97316' : '#a8a29e', b.flaming);
          boulders.splice(i, 1);
        }
      }
    },
    onDrawWorld(ctx) {
      for (const c of catapults) {
        ctx.save();
        ctx.translate(c.x, c.y);
        ctx.scale(1.65, 1.65);
        if (c.facing === -1) ctx.scale(-1, 1);
        const col = (c.owner && c.owner.color) ? c.owner.color : '#b45309';

        // Thanh máu sát ngay trên khung xe
        ctx.save();
        if (c.facing === -1) ctx.scale(-1, 1);
        ctx.fillStyle = 'rgba(0,0,0,.7)'; ctx.fillRect(-26, -66, 52, 5);
        ctx.fillStyle = col; ctx.fillRect(-26, -66, 52 * clamp(c.hp / c.maxHp, 0, 1), 5);
        ctx.restore();

        // Cột cờ gỗ & lá cờ phe (đã vẽ cột thẳng đứng!)
        ctx.strokeStyle = '#451a03'; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.moveTo(-26, -4); ctx.lineTo(-26, -48); ctx.stroke();
        ctx.fillStyle = col; ctx.strokeStyle = '#fef08a'; ctx.lineWidth = 1.2;
        ctx.beginPath(); ctx.moveTo(-25, -48); ctx.lineTo(-8, -41); ctx.lineTo(-25, -34); ctx.closePath(); ctx.fill(); ctx.stroke();

        // Cần bắn xoay đặt trên đỉnh khung chữ A (4, -26) -> KHÔNG chọc xuyên bánh xe!
        const armAng = c.armAnim > 0.55 ? (0.85 - (1 - c.armAnim) * 2.4) : (-0.32 + c.armAnim * 0.9);
        ctx.save(); ctx.translate(4, -26); ctx.rotate(armAng);
        ctx.strokeStyle = '#78350f'; ctx.lineWidth = 6.5; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(-42, -16); ctx.stroke();
        // Gáo gỗ đựng đá
        ctx.fillStyle = '#451a03';
        ctx.beginPath(); ctx.arc(-42, -16, 10.5, 0.2, Math.PI + 0.2); ctx.fill();
        // Đá nằm gọn trong lòng gáo khi đang nạp
        if (c.fireCd < 2.8) {
          ctx.fillStyle = '#64748b'; ctx.strokeStyle = '#1e293b'; ctx.lineWidth = 1.5;
          ctx.beginPath(); ctx.arc(-42, -21, 8.5, 0, 6.283); ctx.fill(); ctx.stroke();
        }
        ctx.restore();

        // Khung gỗ chữ A dày chắc chắn
        ctx.strokeStyle = '#5c2808'; ctx.lineWidth = 5; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
        ctx.beginPath();
        ctx.moveTo(-22, -2); ctx.lineTo(4, -28); ctx.lineTo(24, -2);
        ctx.moveTo(-10, -14); ctx.lineTo(14, -14);
        ctx.stroke();

        // Bệ gỗ ngang
        ctx.fillStyle = '#92400e'; ctx.strokeStyle = '#291205'; ctx.lineWidth = 2;
        ctx.fillRect(-34, -4, 68, 12); ctx.strokeRect(-34, -4, 68, 12);

        // Chốt trục đồng
        ctx.fillStyle = '#fbbf24';
        ctx.beginPath(); ctx.arc(4, -26, 4, 0, 6.283); ctx.fill();

        // 2 bánh xe gỗ có nan hoa
        for (const wx of [-22, 22]) {
          ctx.save(); ctx.translate(wx, 12); ctx.rotate(c.wheelRot);
          ctx.fillStyle = '#451a03'; ctx.strokeStyle = '#d97706'; ctx.lineWidth = 3;
          ctx.beginPath(); ctx.arc(0, 0, 14, 0, 6.283); ctx.fill(); ctx.stroke();
          ctx.strokeStyle = '#78350f'; ctx.lineWidth = 2;
          ctx.beginPath(); ctx.moveTo(-13, 0); ctx.lineTo(13, 0); ctx.moveTo(0, -13); ctx.lineTo(0, 13); ctx.stroke();
          ctx.restore();
        }
        ctx.restore();
      }
      for (const b of boulders) {
        ctx.save(); ctx.translate(b.x, b.y); ctx.scale(1.5, 1.5); ctx.rotate(b.rot);
        if (b.flaming) setGlow(ctx, '#f97316', 16);
        ctx.fillStyle = b.flaming ? '#7c2d12' : '#57534e';
        ctx.strokeStyle = b.flaming ? '#fde047' : '#1c1917';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(-14, -6); ctx.lineTo(-4, -15); ctx.lineTo(12, -11); ctx.lineTo(15, 6); ctx.lineTo(2, 15); ctx.lineTo(-13, 10);
        ctx.closePath(); ctx.fill(); ctx.stroke();
        ctx.restore();
      }
    },
  });
})();
