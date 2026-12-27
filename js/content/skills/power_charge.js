'use strict';

// ================================================================
// SKILL: GỒNG SỨC MẠNH (Cộng dồn 1.2 -> 1.4 -> 1.6 -> ... mãi mãi)
// ================================================================
(() => {
  const BOOST = ['damage', 'speed', 'attackSpeed', 'defense', 'critRate', 'critDamage', 'kbResist', 'tenacity'];

  Registry.registerSkill({
    id: 'powerCharge',
    name: 'Gồng Sức Mạnh (+0.2×/lần)',
    cat: 'advanced',
    mp: 0,
    cd: 8.0,
    getPowerScore(cfg) {
      return cfg.skills.includes('powerCharge') ? 38 : 0;
    },
    onInitFighter(fighter) {
      fighter.pluginData._pcStacks = 0;
      fighter.pluginData._pcTimer = 0;
      fighter.pluginData._pcCd = 4.5;
    },
    onCalcStat(fighter, key, val) {
      const st = fighter.pluginData._pcStacks || 0;
      if (st > 0 && BOOST.includes(key)) {
        return val * (1 + st * 0.2);
      }
      return val;
    },
    onUpdateAI(fighter, all, dt) {
      if (!fighter.skills.has('powerCharge') || fighter.dead || fighter.stun > 0 || fighter.absoluteStunTimer > 0) return false;
      const d = fighter.pluginData;
      if ((d._pcTimer || 0) > 0) {
        d._pcTimer -= dt;
        fighter.commitMode = 'HOLD';
        fighter.state = 'IDLE';
        if (Math.random() < 0.6) {
          spawnParts(fighter.hip.x + rand(-24, 24), fighter.hip.y + rand(-36, 20), '#fde047', 1, 4, 16, 3.2);
        }
        if (d._pcTimer <= 0) {
          d._pcStacks = (d._pcStacks || 0) + 1;
          d._pcCd = 8.0;
          const mult = (1 + d._pcStacks * 0.2).toFixed(1);
          spawnRing(fighter.hip.x, fighter.hip.y, '#fde047', 120, 7);
          spawnPopup(fighter.head.x, fighter.head.y - 32, `GỒNG ×${mult}!!`, '#fde047', 17);
          playSFX('anime');
        }
        return true;
      }
      d._pcCd = Math.max(0, (d._pcCd || 0) - dt);
      if (d._pcCd <= 0 && fighter.state === 'RUN' && Math.random() < 0.025) {
        d._pcTimer = 1.4;
        spawnPopup(fighter.head.x, fighter.head.y - 26, 'GỒNG LỰC...', '#fbbf24', 13);
        return true;
      }
      return false;
    },
    onDrawFighter(ctx, f) {
      if (!f.skills.has('powerCharge') || f.dead) return;
      if ((f.pluginData._pcTimer || 0) > 0) {
        ctx.save();
        const r = 56 * f.scale + Math.sin(simTime * 22) * 8;
        const g = ctx.createRadialGradient(f.chest.x, f.chest.y + 8, 8, f.chest.x, f.chest.y + 8, r);
        g.addColorStop(0, 'rgba(254,240,138,.45)');
        g.addColorStop(1, 'rgba(254,240,138,0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(f.chest.x, f.chest.y + 8, r, 0, 6.283);
        ctx.fill();
        ctx.restore();
      }
    },
    getHUDTags(fighter) {
      const st = fighter.pluginData._pcStacks || 0;
      return st > 0 ? ` 💪×${(1 + st * 0.2).toFixed(1)}` : '';
    },
  });
})();