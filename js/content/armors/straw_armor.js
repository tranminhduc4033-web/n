'use strict';

(() => {
  Registry.registerArmor({
    id: 'strawArmor',
    name: 'Giáp Rơm (Dễ Cháy)',
    parts: PART_KEYS,
    dur: 6,
    dmgRed: 0.14,
    spdPen: -0.15,
    atkSpdPen: 0,
    color: '#eab308',
    acc: '#fef08a',
    getPowerScore(cfg) {
      let c = 0;
      for (const pk of PART_KEYS) if (cfg.armors && cfg.armors[pk] === 'strawArmor') c++;
      return c * 2;
    },
    onUpdatePassive(fighter, all, dt) {
      if (fighter.dead || fighter.pixelTimer > 0) return;
      const hasStraw = PART_KEYS.some(pk => fighter.armor[pk].id === 'strawArmor' && fighter.armor[pk].dur > 0 && fighter.armor[pk].assembled);
      if (!hasStraw) { fighter.pluginData._strawBurn = 0; return; }

      const d = fighter.pluginData;
      if (fighter.burnTimer > 0 || hazards.some(h => h.kind === 'firePuddle' && dist(fighter.hip.x, fighter.hip.y, h.x, h.y) < 55)) {
        if ((d._strawBurn || 0) <= 0) spawnPopup(fighter.head.x, fighter.head.y - 28, '🔥 BỐC CHÁY GIÁP RƠM!', '#fb923c', 15);
        d._strawBurn = 5.0;
      }

      if ((d._strawBurn || 0) > 0) {
        d._strawBurn -= dt;
        igniteWebsAndCocoonsAt(fighter.chest.x, fighter.chest.y, 48, fighter);
        if (Math.random() < 0.55) spawnParts(fighter.chest.x + rand(-14, 14), fighter.chest.y + rand(-18, 18), Math.random() < 0.5 ? '#f97316' : '#fde047', 1, 4, 14, 3.4);
        for (const pk of PART_KEYS) {
          if (fighter.armor[pk].id === 'strawArmor') {
            fighter.armor[pk].dur -= dt * 0.45;
            if (fighter.armor[pk].dur <= 0) { fighter.armor[pk].id = 'none'; fighter.armor[pk].dur = 0; }
          }
        }
        for (const o of all) {
          if (o === fighter || o.dead || Registry.isFriendly(fighter, o) || isGodLike(o)) continue;
          if (dist(fighter.chest.x, fighter.chest.y, o.chest.x, o.chest.y) < 52 * Math.max(fighter.scale, o.scale)) {
            o.burnTimer = Math.max(o.burnTimer, 2.5);
            o.burnOwner = fighter;
          }
        }
      }
    },
    onDrawFighter(ctx, f) {
      if (f.voidDead || f.pixelTimer > 0) return;
      const hasStraw = PART_KEYS.some(pk => f.armor[pk].id === 'strawArmor' && f.armor[pk].dur > 0 && f.armor[pk].assembled);
      if (!hasStraw) return;
      const s = f.scale;
      ctx.save();
      ctx.strokeStyle = (f.pluginData._strawBurn || 0) > 0 ? '#fb923c' : '#fde047';
      ctx.lineWidth = 1.6 * s;
      for (let k = -2; k <= 2; k++) {
        ctx.beginPath();
        ctx.moveTo(f.chest.x + k * 5 * s, f.chest.y + 10 * s);
        ctx.lineTo(f.chest.x + k * 9 * s, f.hip.y + 6 * s);
        ctx.stroke();
      }
      ctx.restore();
    },
  });
})();