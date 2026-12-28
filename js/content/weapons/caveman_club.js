'use strict';

(() => {
  Registry.registerWeapon({
    id: 'cavemanClub',
    name: 'Chùy Tiền Sử (Choáng · Đuốc)',
    type: 'melee',
    range: 60,
    dmg: 1.68,
    kb: 1.90,
    cd: 0.48,
    heavy: true,
    critBonus: 12,
    color: '#92400e',
    onUpdatePassive(f, all, dt) {
      if (f.weaponId !== 'cavemanClub' || f.dead) return;
      const d = f.pluginData;
      if (f.burnTimer > 0) d._clubTorch = 6.0;
      if ((d._clubTorch || 0) > 0) {
        d._clubTorch -= dt;
        if (Math.random() < 0.35) spawnParts(f.rHand.x + f.facing * 42 * f.scale, f.rHand.y - 6, '#f97316', 1, 2.5, 12, 3);
      }
    },
    onHit(atk, def, dmg, info) {
      if (!atk || atk.weaponId !== 'cavemanClub' || !def || def.dead || info.isDot || !info.isMeleeBody) return;
      if (!isGodLike(def) && !Registry.isMinorStunImmune(def) && Math.random() < 0.38) {
        def.stun = Math.max(def.stun, 0.85);
        spawnPopup(def.head.x, def.head.y - 26, '🦴 CHOÁNG CHÙY!', '#fde047', 13);
      }
      if ((atk.pluginData._clubTorch || 0) > 0 && !isGodLike(def)) {
        def.burnTimer = Math.max(def.burnTimer, 3.0);
        def.burnOwner = atk;
      }
      const pk = info.partKey;
      if (pk && def.armor[pk] && def.armor[pk].id !== 'none' && def.armor[pk].dur > 0) {
        def.armor[pk].dur = Math.max(0, def.armor[pk].dur - 0.8);
      }
    },
    onDrawWeapon(ctx, f, w, s) {
      // Cán quấn dây da
      ctx.fillStyle = '#fef3c7';
      ctx.fillRect(-10 * s, -3 * s, 14 * s, 6 * s);
      // Thân chùy gỗ to dần về đầu
      const g = ctx.createLinearGradient(0, -11 * s, 0, 11 * s);
      g.addColorStop(0, '#a16207'); g.addColorStop(0.5, '#78350f'); g.addColorStop(1, '#451a03');
      ctx.fillStyle = f.weaponUpgraded ? '#fde047' : g;
      ctx.strokeStyle = '#291205'; ctx.lineWidth = 1.8 * s;
      ctx.beginPath();
      ctx.moveTo(4 * s, -3 * s);
      ctx.lineTo(44 * s, -12 * s);
      ctx.quadraticCurveTo(60 * s, -8 * s, 58 * s, 0);
      ctx.quadraticCurveTo(60 * s, 8 * s, 44 * s, 12 * s);
      ctx.lineTo(4 * s, 3 * s);
      ctx.closePath(); ctx.fill(); ctx.stroke();
      // Mấu gai gỗ & đá
      ctx.fillStyle = '#cbd5e1';
      for (const [gx, gy, r] of [[34, -10, 4], [48, -9, 5], [40, 10, 4.5], [52, 6, 4]]) {
        ctx.beginPath(); ctx.moveTo((gx - 3) * s, gy * s); ctx.lineTo(gx * s, (gy + (gy < 0 ? -r : r)) * s); ctx.lineTo((gx + 3) * s, gy * s); ctx.fill();
      }
      if ((f.pluginData._clubTorch || 0) > 0) {
        setGlow(ctx, '#f97316', 16);
        ctx.fillStyle = '#fb923c';
        ctx.beginPath(); ctx.arc(49 * s, 0, 11 * s, 0, 6.283); ctx.fill();
      }
    },
  });
})();