'use strict';

// ================================================================
// WEAPON: HỘP QUÀ (Ném cho địch hoặc tự mở -> hiệu ứng siêu dị)
// ================================================================
(() => {
  const boxes = [];

  function openGift(owner, target) {
    if (!target || target.dead) return;
    const x = target.chest.x, y = target.chest.y;
    spawnRing(x, y, '#f43f5e', 95, 6);
    spawnParts(x, y, '#fde047', 18, 9, 24, 4);
    playSFX('music');

    const roll = Math.random();
    if (roll < 0.04) {
      // WIN LUÔN!
      for (const f of fighters) {
        if (f !== target && !f.dead && !Registry.isFriendly(target, f)) {
          f.dead = true; f.hp = 0; f.voidDead = true; f.releaseAllLinks();
        }
      }
      for (let i = dragons.length - 1; i >= 0; i--) {
        const dr = dragons[i];
        if (dr.owner !== target && !Registry.isFriendly(target, dr.owner)) {
          dr.dead = true; dragons.splice(i, 1);
        }
      }
      for (const p of Registry.getActivePets()) {
        if (p.owner !== target && !Registry.isFriendly(target, p.owner)) p.dead = true;
      }
      target.healAllPartsFull();
      winnerText = `${target.name.toUpperCase()} THẮNG (HỘP QUÀ)!`;
      winnerColor = '#fde047';
      koTimer = 3.0;
      flashAlpha = 0.85;
      spawnPopup(target.head.x, target.head.y - 36, '🎁 WIN LUÔN!!', '#fde047', 24);
      playSFX('isekaiChime');
    } else if (roll < 0.09) {
      // CHẾT LUÔN!
      for (const p of Object.values(target.parts)) p.hp = 0;
      target.pixelHp = 0; target.hp = 0;
      target.lastAttackerId = owner ? owner.id : -1;
      spawnPopup(target.head.x, target.head.y - 36, '🎁 CHẾT LUÔN!!', '#ef4444', 22);
      checkDeathOrAnime(target, true);
    } else if (roll < 0.24) {
      // 1 trong tất cả vũ khí
      const pool = WEAPONS.filter(w => w.id !== 'none' && w.id !== 'giftBox');
      if (pool.length) {
        const w = pool[Math.floor(Math.random() * pool.length)];
        target.weaponId = w.id;
        target.weaponUpgraded = false;
        if (w.id === 'divineShield') target.divineShieldActive = true;
        spawnPopup(target.head.x, target.head.y - 32, `🎁 ${w.name.toUpperCase()}!`, '#fef08a', 15);
      }
    } else if (roll < 0.39) {
      // Hồi 100% HP
      target.healAllPartsFull();
      spawnPopup(target.head.x, target.head.y - 32, '🎁 HỒI 100% HP!', '#4ade80', 17);
    } else if (roll < 0.50) {
      // Tăng ×5 chỉ số
      target.statMult *= 5;
      spawnRing(target.hip.x, target.hip.y, '#fde047', 160, 10);
      spawnPopup(target.head.x, target.head.y - 34, '🎁 ×5 CHỈ SỐ!!', '#fde047', 20);
      playSFX('anime');
    } else if (roll < 0.64) {
      // Nổ tung
      explodeAt(x, y, owner || null, 145, 58, 19, '#f97316', true);
      spawnPopup(target.head.x, target.head.y - 32, '🎁 BÙM!!', '#fb923c', 18);
    } else if (roll < 0.76) {
      // Mất 2 tay
      for (const pk of ['lArm', 'rArm']) {
        target.parts[pk].hp = 0;
        target.parts[pk].broken = true;
      }
      target.weaponId = 'none';
      target.hp = Math.max(1, Math.round(target.totalHp()));
      spawnPopup(target.head.x, target.head.y - 32, '🎁 MẤT 2 TAY!', '#ef4444', 17);
      playSFX('armorBreak');
    } else if (roll < 0.88) {
      // Mất 2 chân
      for (const pk of ['lLeg', 'rLeg']) {
        target.parts[pk].hp = 0;
        target.parts[pk].broken = true;
      }
      target.hp = Math.max(1, Math.round(target.totalHp()));
      spawnPopup(target.head.x, target.head.y - 32, '🎁 MẤT 2 CHÂN!', '#ef4444', 17);
      playSFX('armorBreak');
    } else {
      // Bị teo nhỏ
      target.shrinkTimer = 8.0;
      spawnPopup(target.head.x, target.head.y - 32, '🎁 TEO NHỎ!', '#e879f9', 17);
      playSFX('timestop');
    }
  }

  Registry.registerWeapon({
    id: 'giftBox',
    name: 'Hộp Quà',
    type: 'ranged',
    range: 460,
    dmg: 0,
    kb: 0,
    cd: 2.2,
    color: '#f43f5e',
    getPowerScore(cfg) {
      return cfg.weapon === 'giftBox' ? 28 : 0;
    },
    onStartMatch() {
      boxes.length = 0;
    },
    onFireRanged(fighter, opp) {
      if (Math.random() < 0.35 || !opp || opp.isDragonProxy) {
        openGift(fighter, fighter);
      } else {
        const a = Math.atan2(opp.chest.y - fighter.rHand.y - 45, opp.chest.x - fighter.rHand.x);
        boxes.push({
          x: fighter.rHand.x,
          y: fighter.rHand.y,
          vx: Math.cos(a) * 14,
          vy: Math.sin(a) * 14 - 3,
          owner: fighter,
          life: 2.6,
          rot: 0,
        });
        spawnPopup(fighter.head.x, fighter.head.y - 24, 'NÉM QUÀ!', '#f43f5e', 13);
        playSFX('boing');
      }
      fighter.weaponCd = 2.2 / Math.max(0.5, fighter.stat('attackSpeed'));
      return true;
    },
    onUpdateWorld(dt, grav) {
      for (let i = boxes.length - 1; i >= 0; i--) {
        const b = boxes[i];
        b.life -= dt;
        b.vy += (isGravityRoom ? 0.05 : grav * 0.45);
        b.x += b.vx;
        b.y += b.vy;
        b.rot += 0.16;

        let hitTarget = null;
        for (const f of fighters) {
          if (f === b.owner || f.dead) continue;
          if (dist(b.x, b.y, f.chest.x, f.chest.y) < 34 * f.scale) {
            hitTarget = f;
            break;
          }
        }
        if (hitTarget) {
          openGift(b.owner, hitTarget);
          boxes.splice(i, 1);
          continue;
        }
        const sy = getSurf(b.x, b.y);
        if (b.life <= 0 || b.y > sy - 10 || b.x < WALL_L - 40 || b.x > WALL_R + 40) {
          const near = fighters
            .filter(f => !f.dead)
            .sort((a, c) => dist(b.x, b.y, a.chest.x, a.chest.y) - dist(b.x, b.y, c.chest.x, c.chest.y))[0];
          if (near && dist(b.x, b.y, near.chest.x, near.chest.y) < 95) openGift(b.owner, near);
          else spawnParts(b.x, b.y, '#f43f5e', 10, 6, 20, 3.5);
          boxes.splice(i, 1);
        }
      }
    },
    onDrawWorld(ctx) {
      for (const b of boxes) {
        ctx.save();
        ctx.translate(b.x, b.y);
        ctx.rotate(b.rot);
        ctx.fillStyle = '#e11d48';
        ctx.strokeStyle = '#fef08a';
        ctx.lineWidth = 2.5;
        ctx.fillRect(-13, -13, 26, 26);
        ctx.strokeRect(-13, -13, 26, 26);
        ctx.fillStyle = '#fde047';
        ctx.fillRect(-3, -13, 6, 26);
        ctx.fillRect(-13, -3, 26, 6);
        ctx.restore();
      }
    },
    onDrawWeapon(ctx, fighter, w, s) {
      ctx.fillStyle = '#e11d48';
      ctx.strokeStyle = '#fef08a';
      ctx.lineWidth = 2 * s;
      ctx.fillRect(2 * s, -10 * s, 20 * s, 20 * s);
      ctx.strokeRect(2 * s, -10 * s, 20 * s, 20 * s);
      ctx.fillStyle = '#fde047';
      ctx.fillRect(10 * s, -10 * s, 4 * s, 20 * s);
      ctx.fillRect(2 * s, -2 * s, 20 * s, 4 * s);
    },
  });
})();
