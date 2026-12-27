'use strict';

// ================================================================
// WEAPON: GẬY BÓNG CHÀY (Tầm tốt · Dame cao · Choáng mạnh)
// ================================================================
(() => {
  Registry.registerWeapon({
    id: 'baseballBat',
    name: 'Gậy Bóng Chày',
    type: 'melee',
    range: 64,
    dmg: 1.72,
    kb: 1.75,
    cd: 0.40,
    critBonus: 10,
    heavy: true,
    color: '#d97706',
    getPowerScore(cfg) {
      return cfg.weapon === 'baseballBat' ? 28 : 0;
    },
    onHit(attacker, target, dmg, info) {
      if (!attacker || attacker.weaponId !== 'baseballBat' || !target || target.dead || info.isDot || !info.isMeleeBody) return;
      if (!isGodLike(target) && !Registry.isMinorStunImmune(target)) {
        target.stun = Math.max(target.stun, info.partKey === 'head' ? 0.95 : 0.65);
        spawnPopup(target.head.x, target.head.y - 24, 'CHOÁNG!', '#fde047', 13);
      }
    },
    onDrawWeapon(ctx, fighter, w, s) {
      ctx.fillStyle = '#451a03';
      ctx.fillRect(-10 * s, -2.5 * s, 14 * s, 5 * s);
      const bg = ctx.createLinearGradient(0, -6 * s, 0, 6 * s);
      bg.addColorStop(0, '#f59e0b');
      bg.addColorStop(1, '#92400e');
      ctx.fillStyle = fighter.weaponUpgraded ? '#fef08a' : bg;
      ctx.strokeStyle = '#3b1806';
      ctx.lineWidth = 1.6 * s;
      ctx.beginPath();
      ctx.moveTo(4 * s, -2.5 * s);
      ctx.lineTo(58 * s, -6.5 * s);
      ctx.quadraticCurveTo(64 * s, 0, 58 * s, 6.5 * s);
      ctx.lineTo(4 * s, 2.5 * s);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    },
  });
})();