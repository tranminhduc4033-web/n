'use strict';

// ================================================================
// WEAPON: CẦN CÂU (Kéo địch lại & Móc cướp vũ khí địch thay cho cần câu)
// ================================================================
(() => {
  const lines = [];

  Registry.registerWeapon({
    id: 'fishingRod',
    name: 'Cần Câu (Móc Vũ Khí)',
    type: 'ranged',
    range: 480,
    dmg: 0.45,
    kb: 0.4,
    cd: 1.55,
    color: '#a16207',
    getPowerScore(cfg) {
      return cfg.weapon === 'fishingRod' ? 25 : 0;
    },
    onStartMatch() {
      lines.length = 0;
    },
    onFireRanged(fighter, opp) {
      if (lines.some(l => l.owner === fighter)) return true;
      const aimWeapon = opp.weaponId && opp.weaponId !== 'none' && Math.random() < 0.55;
      const tx = aimWeapon && opp.rHand ? opp.rHand.x : opp.chest.x;
      const ty = aimWeapon && opp.rHand ? opp.rHand.y : opp.chest.y;
      const a = Math.atan2(ty - fighter.rHand.y, tx - fighter.rHand.x);
      lines.push({
        owner: fighter, x: fighter.rHand.x, y: fighter.rHand.y,
        vx: Math.cos(a) * 23, vy: Math.sin(a) * 23,
        state: 'fly', target: null, stolenId: null, life: 1.4,
      });
      playSFX('spit');
      fighter.weaponCd = 1.55 / Math.max(0.5, fighter.stat('attackSpeed'));
      return true;
    },
    onUpdateWorld(dt) {
      for (let i = lines.length - 1; i >= 0; i--) {
        const l = lines[i];
        l.life -= dt;
        if (!l.owner || l.owner.dead || l.owner.weaponId !== 'fishingRod' || l.life <= 0) {
          if (l.stolenId) {
            droppedWeapons.push({ id: l.stolenId, x: l.x, y: l.y, vx: 0, vy: -3, rot: 0, vrot: 0.1, pickupCd: 0.3, grounded: false });
          }
          lines.splice(i, 1);
          continue;
        }
        if (l.state === 'fly') {
          l.x += l.vx; l.y += l.vy;
          for (const f of fighters) {
            if (f === l.owner || f.dead || Registry.isFriendly(l.owner, f)) continue;
            if (f.weaponId !== 'none' && f.rHand && dist(l.x, l.y, f.rHand.x, f.rHand.y) < 34 * f.scale && Math.random() < 0.65) {
              l.stolenId = f.weaponId;
              f.weaponId = 'none';
              f.weaponUpgraded = false;
              f.divineShieldActive = false;
              l.state = 'reelWeapon';
              l.life = 1.0;
              playSFX('parry');
              spawnPopup(f.rHand.x, f.rHand.y - 24, 'MÓC MẤT VŨ KHÍ!', '#fde047', 14);
              break;
            }
            if (dist(l.x, l.y, f.chest.x, f.chest.y) < 30 * f.scale) {
              l.target = f;
              l.state = 'reelEnemy';
              l.life = 0.65;
              dealDamage(l.owner, f, l.owner.stat('damage') * 0.45, l.x, l.y, 0, -2, false, 'hit', 'CẮN CÂU!', 'torso', true);
              break;
            }
          }
          if (l.x < WALL_L || l.x > WALL_R || l.y < CEIL || l.y > FLOOR) l.life = 0;
        } else if (l.state === 'reelEnemy') {
          const t = l.target;
          if (!t || t.dead) { lines.splice(i, 1); continue; }
          l.x = t.chest.x; l.y = t.chest.y;
          const dx = l.owner.chest.x - t.chest.x, dy = l.owner.chest.y - t.chest.y;
          for (const n of t.nodes) addV(n, dx * 0.036, dy * 0.036 - 0.18);
        } else if (l.state === 'reelWeapon') {
          const dx = l.owner.rHand.x - l.x, dy = l.owner.rHand.y - l.y, d = Math.hypot(dx, dy) || 1;
          l.x += (dx / d) * 24; l.y += (dy / d) * 24;
          if (d < 26) {
            l.owner.weaponId = l.stolenId;
            l.owner.weaponUpgraded = false;
            l.owner.divineShieldActive = (l.stolenId === 'divineShield');
            spawnPopup(l.owner.head.x, l.owner.head.y - 26, `CÂU ĐƯỢC ${WMAP[l.stolenId] ? WMAP[l.stolenId].name.toUpperCase() : ''}!`, '#4ade80', 14);
            lines.splice(i, 1);
          }
        }
      }
    },
    onDrawWorld(ctx) {
      for (const l of lines) {
        const sx = l.owner.rHand.x + l.owner.facing * 44 * l.owner.scale;
        const sy = l.owner.rHand.y - 12 * l.owner.scale;
        ctx.save();
        ctx.strokeStyle = '#e2e8f0';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(sx, sy);
        ctx.lineTo(l.x, l.y);
        ctx.stroke();
        ctx.fillStyle = l.stolenId ? ((WMAP[l.stolenId] && WMAP[l.stolenId].color) || '#fde047') : '#ef4444';
        ctx.beginPath();
        ctx.arc(l.x, l.y, l.stolenId ? 8 : 5, 0, 6.283);
        ctx.fill();
        ctx.restore();
      }
    },
    onDrawWeapon(ctx, fighter, w, s) {
      ctx.strokeStyle = '#a16207';
      ctx.lineWidth = 3.2 * s;
      ctx.beginPath();
      ctx.moveTo(-6 * s, 0);
      ctx.quadraticCurveTo(22 * s, -6 * s, 46 * s, -12 * s);
      ctx.stroke();
      ctx.fillStyle = '#475569';
      ctx.beginPath();
      ctx.arc(6 * s, 3 * s, 4 * s, 0, 6.283);
      ctx.fill();
    },
  });
})();