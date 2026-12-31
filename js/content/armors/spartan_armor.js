'use strict';

(() => {
  function countSpartan(f) {
    if (!f || !f.armor || f.pixelTimer > 0) return 0;
    let c = 0;
    for (const pk of PART_KEYS) {
      const ar = f.armor[pk];
      if (ar && ar.id === 'spartanArmor' && ar.dur > 0 && ar.assembled) c++;
    }
    return c;
  }

  function countPhalanxAllies(f) {
    if (!f || f.dead || countSpartan(f) < 6) return 0;
    let c = 0;
    for (const o of fighters) {
      if (o === f || o.dead || !Registry.isFriendly(f, o)) continue;
      const hasShieldOrSpartan = countSpartan(o) >= 6 || ['shield', 'vikingShield', 'divineShield'].includes(o.weaponId);
      if (hasShieldOrSpartan && dist(f.hip.x, f.hip.y, o.hip.x, o.hip.y) < 120) c++;
    }
    return Math.min(3, c);
  }

  Registry.registerArmor({
    id: 'spartanArmor',
    name: 'Giáp Spartan',
    parts: PART_KEYS,
    dur: 20,
    dmgRed: 0.40,
    spdPen: 0.08,
    atkSpdPen: 0,
    color: '#d97706',
    acc: '#fef08a',
    onCalcStat(f, key, val) {
      const cnt = countSpartan(f);
      if (!cnt) return val;
      const ph = countPhalanxAllies(f);
      if (key === 'kbResist') return Math.min(99, val + cnt * 2 + ph * 12);
      if (key === 'damage' && ph > 0) return val * (1 + ph * 0.08);
      return val;
    },
    onIncomingDamage(atk, def, ctx) {
      if (ctx.phase !== 'scale' || !def || ctx.isDot) return false;
      const ph = countPhalanxAllies(def);
      if (ph > 0) ctx.dmg *= (1 - ph * 0.16); // Full 6 đứng cạnh đồng đội giảm tới 48%
      return false;
    },
    onDrawWorld(ctx) {
      const sps = fighters.filter(f => !f.dead && countSpartan(f) >= 6);
      if (sps.length < 2) return;
      ctx.save();
      ctx.strokeStyle = 'rgba(251,191,36,.42)'; ctx.lineWidth = 3;
      for (let i = 0; i < sps.length; i++) {
        for (let j = i + 1; j < sps.length; j++) {
          if (Registry.isFriendly(sps[i], sps[j]) && dist(sps[i].hip.x, sps[i].hip.y, sps[j].hip.x, sps[j].hip.y) < 120) {
            ctx.beginPath();
            ctx.moveTo(sps[i].chest.x, sps[i].chest.y + 4);
            ctx.lineTo(sps[j].chest.x, sps[j].chest.y + 4);
            ctx.stroke();
          }
        }
      }
      ctx.restore();
    },
    onDrawFighter(ctx, f) {
      if (!f.dead && f.isInvisible && f.isInvisible()) ctx.globalAlpha *= 0.14;
      if (f.voidDead || f.pixelTimer > 0) return;
      const cnt = countSpartan(f);
      if (!cnt) return;
      const s = f.scale, fl = f.facing, eaten = f.eatenParts || {};
      ctx.save();
      // Thân: áo choàng đỏ + váy giáp chiến binh pteruges
      if (!eaten.torso && f.armor.torso.id === 'spartanArmor' && f.armor.torso.dur > 0 && f.armor.torso.assembled) {
        ctx.fillStyle = '#b91c1c'; ctx.strokeStyle = '#fbbf24'; ctx.lineWidth = 1.4 * s;
        ctx.beginPath();
        ctx.moveTo(f.chest.x, f.chest.y - 2 * s);
        ctx.lineTo(f.chest.x - fl * (24 + Math.sin(simTime * 8 + f.id) * 4) * s, f.hip.y + 24 * s);
        ctx.lineTo(f.chest.x - fl * 5 * s, f.hip.y + 26 * s);
        ctx.closePath(); ctx.fill(); ctx.stroke();

        const mx = (f.hip.x + f.chest.x) * 0.5, my = (f.hip.y + f.chest.y) * 0.5;
        ctx.save(); ctx.translate(mx, my);
        ctx.rotate(Math.atan2(f.chest.y - f.hip.y, f.chest.x - f.hip.x) + Math.PI / 2);
        ctx.fillStyle = '#78350f';
        for (let k = -7; k <= 5; k += 4) ctx.fillRect(k * s, 9 * s, 3 * s, 9 * s);
        ctx.restore();
      }
      // Đầu: Mũ đồng + mào lông đỏ vòng cung đầy đặn
      if (!eaten.head && f.armor.head.id === 'spartanArmor' && f.armor.head.dur > 0 && f.armor.head.assembled) {
        const ha = Math.atan2(f.head.y - f.chest.y, f.head.x - f.chest.x) + Math.PI / 2;
        ctx.save(); ctx.translate(f.head.x, f.head.y); ctx.rotate(ha);
        const r = f.head.r;
        // Mào lông đỏ vòng cung dày
        ctx.fillStyle = '#dc2626'; ctx.strokeStyle = '#7f1d1d'; ctx.lineWidth = 1.2 * s;
        ctx.beginPath();
        ctx.arc(0, -r * 0.65, r * 1.15, Math.PI * 1.05, Math.PI * 1.95);
        ctx.lineTo(fl * r * 0.4, -r * 0.85);
        ctx.quadraticCurveTo(0, -r * 1.35, -fl * r * 0.8, -r * 0.85);
        ctx.closePath(); ctx.fill(); ctx.stroke();
        // Đế mào vàng
        ctx.fillStyle = '#fbbf24';
        ctx.fillRect(-4 * s, -r * 1.18, 8 * s, 3.5 * s);
        // Mũ đồng che mặt
        ctx.fillStyle = '#d97706'; ctx.strokeStyle = '#fef08a'; ctx.lineWidth = 1.5 * s;
        ctx.beginPath(); ctx.arc(0, 0, r * 1.14, Math.PI * 0.78, Math.PI * 2.22);
        ctx.lineTo(r * 0.95, r * 0.65); ctx.lineTo(-r * 0.95, r * 0.65); ctx.closePath(); ctx.fill(); ctx.stroke();
        // Khe chữ T tối
        ctx.fillStyle = '#0f172a';
        ctx.fillRect(fl * 2 * s - 2 * s, -2.5 * s, 8 * s, 3 * s);
        ctx.fillRect(fl * 4 * s, -2 * s, 2.6 * s, 9 * s);
        ctx.restore();
      }
      ctx.restore();
    },
    getHUDTags(f) {
      if (countSpartan(f) < 6) return '';
      const ph = countPhalanxAllies(f);
      return ph > 0 ? ` 🛡️(${ph})` : ' 🛡️';
    },
  });
})();