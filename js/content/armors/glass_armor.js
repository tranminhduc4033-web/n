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
    name: 'Giáp Thủy Tinh',
    parts: PART_KEYS,
    dur: 2,
    dmgRed: 0.12,
    spdPen: 0,
    atkSpdPen: 0,
    color: 'rgba(186,230,253,0.28)',
    acc: '#e0f2fe',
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
      const s = f.scale, e = f.eatenParts || {};
      ctx.strokeStyle = 'rgba(255,255,255,.82)';
      ctx.lineWidth = 1.6 * s;
      const shine = (x1, y1, x2, y2) => {
        ctx.beginPath();
        ctx.moveTo(x1, y1);
        ctx.lineTo(x2, y2);
        ctx.stroke();
      };
      if (f.armor.torso.id === 'glassArmor' && f.armor.torso.dur > 0 && f.armor.torso.assembled && !e.torso) {
        shine(f.chest.x - 5 * s, f.chest.y - 7 * s, f.chest.x + 4 * s, f.chest.y + 2 * s);
        shine(f.chest.x + 2 * s, f.chest.y + 5 * s, f.chest.x + 7 * s, f.chest.y + 10 * s);
      }
      if (f.armor.head.id === 'glassArmor' && f.armor.head.dur > 0 && f.armor.head.assembled && !e.head) {
        shine(f.head.x - 4 * s, f.head.y - 4 * s, f.head.x + 2 * s, f.head.y + 2 * s);
      }
      for (const [pk, a, b] of [['lArm', f.lElbow, f.lHand], ['rArm', f.rElbow, f.rHand], ['lLeg', f.lKnee, f.lFoot], ['rLeg', f.rKnee, f.rFoot]]) {
        const ar = f.armor[pk];
        if (ar.id !== 'glassArmor' || ar.dur <= 0 || !ar.assembled || e[pk]) continue;
        const dx = b.x - a.x, dy = b.y - a.y;
        shine(a.x + dx * 0.42 - dy * 0.08, a.y + dy * 0.42 + dx * 0.08, a.x + dx * 0.68 - dy * 0.08, a.y + dy * 0.68 + dx * 0.08);
      }
      ctx.restore();
    },
  });
})();