'use strict';

(() => {
  function countGlass(f) {
    if (!f || !f.armor || f.pixelTimer > 0) return 0;
    let c = 0;
    for (const pk of PART_KEYS) {
      const ar = f.armor[pk];
      if (ar && ar.id === 'glassArmor' && ar.dur > 0 && ar.assembled) c++;
    }
    return c;
  }

  Registry.registerArmor({
    id: 'glassArmor',
    name: 'Giáp Thủy Tinh (+Dame/Vỡ Mảnh)',
    parts: PART_KEYS,
    dur: 2,
    dmgRed: 0.12,
    spdPen: 0,
    atkSpdPen: 0,
    color: '#bae6fd',
    acc: '#ffffff',
    getPowerScore(cfg) {
      let c = 0;
      for (const pk of PART_KEYS) if (cfg.armors && cfg.armors[pk] === 'glassArmor') c++;
      return c * 3;
    },
    onCalcStat(fighter, key, val) {
      const cnt = countGlass(fighter);
      if (!cnt) return val;
      if (key === 'damage') return val * (1 + cnt * 0.10);
      if (key === 'critRate') return Math.min(100, val + cnt * 5);
      return val;
    },
    onUpdatePassive(fighter, all) {
      if (fighter.dead) return;
      const d = fighter.pluginData;
      const cnt = countGlass(fighter);
      if (d._glassPrev !== undefined && cnt < d._glassPrev) {
        spawnArmorShards(fighter.chest.x, fighter.chest.y, '#e0f2fe', 14);
        playSFX('shatter');
        spawnPopup(fighter.head.x, fighter.head.y - 26, '💎 VỠ MẢNH KÍNH!', '#bae6fd', 13);
        for (const o of all) {
          if (o === fighter || o.dead || Registry.isFriendly(fighter, o)) continue;
          if (dist(fighter.chest.x, fighter.chest.y, o.chest.x, o.chest.y) < 130) {
            if (!isGodLike(o)) { o.bleedTimer = Math.max(o.bleedTimer, 3.5); o.bleedOwner = fighter; }
            dealDamage(fighter, o, 10, o.chest.x, o.chest.y, Math.sign(o.hip.x - fighter.hip.x) * 6, -3, false, 'shatter', 'CẮT KÍNH!', 'torso', true);
          }
        }
      }
      d._glassPrev = cnt;
    },
    onDrawFighter(ctx, f) {
      if (f.voidDead || f.pixelTimer > 0 || !countGlass(f)) return;
      ctx.save();
      ctx.strokeStyle = 'rgba(255,255,255,.85)';
      ctx.lineWidth = 1.8 * f.scale;
      ctx.beginPath();
      ctx.moveTo(f.chest.x - 6 * f.scale, f.chest.y - 2 * f.scale);
      ctx.lineTo(f.chest.x + 4 * f.scale, f.chest.y + 8 * f.scale);
      ctx.stroke();
      ctx.restore();
    },
  });
})();