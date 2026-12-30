'use strict';

(() => {
  function countFrost(f) {
    if (!f || !f.armor || f.pixelTimer > 0) return 0;
    let c = 0;
    for (const pk of PART_KEYS) if (f.armor[pk].id === 'frostArmor' && f.armor[pk].dur > 0 && f.armor[pk].assembled) c++;
    return c;
  }

  Registry.registerArmor({
    id: 'frostArmor',
    name: 'Giáp Băng Giá',
    parts: PART_KEYS,
    dur: 14,
    dmgRed: 0.35,
    spdPen: 0.06,
    atkSpdPen: 0,
    color: '#0284c7',
    acc: '#cffafe',
    getPowerScore(cfg) {
      return countFrost({ armor: Object.fromEntries(PART_KEYS.map(k => [k, { id: cfg.armors ? cfg.armors[k] : 'none', dur: 1, assembled: true }])) }) * 3;
    },
    onCalcStat(fighter, key, val) {
      if (fighter && fighter.pluginData && (fighter.pluginData._frostChill || 0) > 0 && key === 'attackSpeed') {
        return Math.max(0.2, val * 0.6);
      }
      return val;
    },
    onUpdatePassive(fighter, all, dt) {
      if (fighter.pluginData && (fighter.pluginData._frostChill || 0) > 0) {
        fighter.pluginData._frostChill = Math.max(0, fighter.pluginData._frostChill - dt);
      }
      if (fighter.dead) return;
      const cnt = countFrost(fighter);
      if (cnt && !fighter.voidDead && fighter.pixelTimer <= 0 && Math.random() < 1 - Math.exp(-8 * dt)) spawnParts(fighter.chest.x + rand(-18, 18), fighter.chest.y + rand(-22, 22), '#cffafe', 1, 1.5, 16, 2.2);
      if (cnt >= 3) {
        fighter.burnTimer = 0;
        for (const h of hazards) {
          if (h.kind === 'firePuddle' && dist(fighter.hip.x, fighter.hip.y, h.x, h.y) < 58) {
            h.kind = 'glue'; h.life = Math.min(h.life, 4);
            spawnParts(h.x, h.y - 4, '#cffafe', 5, 4, 14, 3);
          }
        }
      }
    },
    onIncomingDamage(atk, def, ctx) {
      if (ctx.phase !== 'scale' || !def || !countFrost(def)) return false;
      if (ctx.sfx === 'flame' || (atk && atk.weaponId === 'flamethrower')) {
        const pk = ctx.forcedPart || guessHitPart(def, ctx.ix, ctx.iy);
        if (def.armor[pk] && def.armor[pk].id === 'frostArmor') {
          def.armor[pk].dur = Math.max(0, def.armor[pk].dur - 1.5);
          spawnPopup(def.head.x, def.head.y - 24, 'TAN CHẢY!', '#fb923c', 12);
        }
      } else if (ctx.isMeleeBody && atk && !atk.dead && !isGodLike(atk)) {
        atk.pluginData._frostChill = 2.2;
        if (Math.random() < 0.22) {
          atk.freezeTimer = Math.max(atk.freezeTimer, 0.7);
          spawnPopup(atk.head.x, atk.head.y - 24, '❄️ ĐÓNG BĂNG!', '#7dd3fc', 13);
        }
      }
      return false;
    },
    onDrawFighter(ctx, f) {
      if (f.voidDead || !countFrost(f)) return;
    },
  });
})();
