'use strict';

(() => {
  function countKnight(f) {
    if (!f || !f.armor || f.pixelTimer > 0) return 0;
    let c = 0;
    for (const pk of PART_KEYS) {
      const ar = f.armor[pk];
      if (ar && ar.id === 'knightArmor' && ar.dur > 0 && ar.assembled) c++;
    }
    return c;
  }

  Registry.registerArmor({
    id: 'knightArmor',
    name: 'Giáp Hiệp Sĩ Hoàng Gia',
    parts: PART_KEYS,
    dur: 24,
    dmgRed: 0.50,
    spdPen: 0.14,
    atkSpdPen: 0.04,
    color: '#cbd5e1',
    acc: '#f59e0b',
    onCalcStat(f, key, val) {
      const cnt = countKnight(f);
      if (cnt < 6) return val;
      if (key === 'kbResist') return Math.min(99, val + 25);
      if (key === 'tenacity') return Math.min(99, val + 20);
      return val;
    },
    onIncomingDamage(atk, def, ctx) {
      if (ctx.phase !== 'scale' || !def || ctx.isDot) return false;
      const cnt = countKnight(def);
      if (cnt > 0 && (ctx.crit || ctx.forceCrit)) {
        // Giảm sát thương chí mạng (10% mỗi mảnh, Full 6 mảnh = giảm 60% phần crit)
        ctx.dmg *= Math.max(0.40, 1 - cnt * 0.10);
      }
      return false;
    },
    onDrawFighter(ctx, f) {
      if (!f.dead && f.isInvisible && f.isInvisible()) ctx.globalAlpha *= 0.14;
      if (f.voidDead || f.pixelTimer > 0) return;
      const cnt = countKnight(f);
      if (!cnt) return;
      const s = f.scale, fl = f.facing, eaten = f.eatenParts || {};
      const capeCol = f.color || '#1d4ed8';

      ctx.save();
      // Áo choàng hoàng gia (khi mặc giáp thân)
      if (!eaten.torso && f.armor.torso.id === 'knightArmor' && f.armor.torso.dur > 0 && f.armor.torso.assembled) {
        ctx.fillStyle = capeCol; ctx.strokeStyle = '#fbbf24'; ctx.lineWidth = 1.6 * s;
        ctx.beginPath();
        ctx.moveTo(f.chest.x, f.chest.y - 3 * s);
        ctx.lineTo(f.chest.x - fl * (25 + Math.sin(simTime * 7 + f.id) * 4) * s, f.hip.y + 28 * s);
        ctx.lineTo(f.chest.x - fl * 6 * s, f.hip.y + 30 * s);
        ctx.closePath(); ctx.fill(); ctx.stroke();

        // Huy hiệu thập tự vàng & giáp vai phồng (pauldrons)
        const mx = (f.hip.x + f.chest.x) * 0.5, my = (f.hip.y + f.chest.y) * 0.5;
        ctx.save(); ctx.translate(mx, my);
        ctx.rotate(Math.atan2(f.chest.y - f.hip.y, f.chest.x - f.hip.x) + Math.PI / 2);
        ctx.fillStyle = '#f59e0b';
        ctx.fillRect(-1.5 * s, -9 * s, 3 * s, 16 * s);
        ctx.fillRect(-6 * s, -4 * s, 12 * s, 3 * s);
        ctx.fillStyle = '#e2e8f0'; ctx.strokeStyle = '#f59e0b'; ctx.lineWidth = 1.4 * s;
        ctx.beginPath(); ctx.arc(-9 * s, -11 * s, 5.2 * s, 0, 6.283); ctx.fill(); ctx.stroke();
        ctx.beginPath(); ctx.arc(9 * s, -11 * s, 5.2 * s, 0, 6.283); ctx.fill(); ctx.stroke();
        ctx.restore();
      }

      // Mũ Hiệp Sĩ thép bóng + khe chữ T + chùm lông hoàng gia (xoay theo góc đầu)
      if (!eaten.head && f.armor.head.id === 'knightArmor' && f.armor.head.dur > 0 && f.armor.head.assembled) {
        const ha = Math.atan2(f.head.y - f.chest.y, f.head.x - f.chest.x) + Math.PI / 2;
        ctx.save(); ctx.translate(f.head.x, f.head.y); ctx.rotate(ha);
        const r = f.head.r;
        // Chùm lông trắng/vàng rủ phía sau đỉnh mũ
        ctx.fillStyle = '#fef08a'; ctx.strokeStyle = '#d97706'; ctx.lineWidth = 1.1 * s;
        ctx.beginPath();
        ctx.moveTo(0, -r * 1.15);
        ctx.quadraticCurveTo(-fl * 14 * s, -r - 12 * s, -fl * 20 * s, -r + 2 * s + Math.sin(simTime * 9) * 2 * s);
        ctx.quadraticCurveTo(-fl * 10 * s, -r - 2 * s, 0, -r * 0.9);
        ctx.closePath(); ctx.fill(); ctx.stroke();
        // Mũ sắt trùm kín
        ctx.fillStyle = '#e2e8f0'; ctx.strokeStyle = '#f59e0b'; ctx.lineWidth = 1.8 * s;
        ctx.beginPath(); ctx.arc(0, 0, r * 1.16, 0, 6.283); ctx.fill(); ctx.stroke();
        // Khe mặt chữ T tối
        ctx.fillStyle = '#0f172a';
        ctx.fillRect(fl * 2 * s - 3 * s, -2 * s, 9 * s, 2.8 * s);
        ctx.fillRect(fl * 4 * s, -2 * s, 2.4 * s, 8 * s);
        ctx.restore();
      }
      ctx.restore();
    },
    getHUDTags(f) { return countKnight(f) >= 6 ? ' 👑🛡️' : ''; },
  });
})();