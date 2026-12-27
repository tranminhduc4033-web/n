'use strict';

(() => {
  Registry.registerModule({
    id: 'gravityFlipModule',
    isZeroGrav(f) {
      return !!(f && f.pluginData && f.pluginData._gravFlipTimer > 0);
    },
    onUpdatePassive(f, all, dt) {
      const d = f.pluginData;
      if ((d._gravFlipTimer || 0) <= 0) return;
      d._gravFlipTimer -= dt;
      if (!f.dead && !f.ridingDragon) {
        for (const n of f.nodes) addV(n, 0, -1.25);
        if (f.head.y <= CEIL + f.head.r + 14 && !d._gravCeilHit) {
          d._gravCeilHit = true;
          dealDamage(d._gravOwner || null, f, 16, f.head.x, CEIL + 8, rand(-4, 4), 2, true, 'hit', 'CẮM TRẦN!', 'head', false);
          if (!isGodLike(f)) f.stun = Math.max(f.stun, 0.65);
        }
      }
      if (d._gravFlipTimer <= 0 && !f.dead && !f.ridingDragon) {
        for (const n of f.nodes) addV(n, 0, 14);
        spawnPopup(f.head.x, f.head.y - 24, 'RƠI TỰ DO!', '#c084fc', 13);
      }
    },
    onDrawFighter(ctx, f) {
      if (!f.dead && (f.pluginData._gravFlipTimer || 0) > 0) {
        ctx.save();
        ctx.strokeStyle = '#c084fc';
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.moveTo(f.hip.x, f.hip.y + 18); ctx.lineTo(f.hip.x, f.hip.y - 18);
        ctx.lineTo(f.hip.x - 6, f.hip.y - 10); ctx.moveTo(f.hip.x, f.hip.y - 18); ctx.lineTo(f.hip.x + 6, f.hip.y - 10);
        ctx.stroke();
        ctx.restore();
      }
    },
  });

  Registry.registerSkill({
    id: 'gravityFlip',
    name: 'Đảo Ngược Trọng Lực (2.4s)',
    cat: 'basic',
    mp: 22,
    cd: 11.0,
    getPowerScore(cfg) { return cfg.skills.includes('gravityFlip') ? 26 : 0; },
    onUpdatePassive(fighter, all) {
      if (!fighter.skills.has('gravityFlip') || fighter.dead || fighter.stun > 0 || fighter.absoluteStunTimer > 0) return;
      if (fighter.isSkillReady('gravityFlip') && Math.random() < 0.025) {
        const opp = all.find(o => o !== fighter && !o.dead && !Registry.isFriendly(fighter, o) && !isGodLike(o) && dist(fighter.hip.x, fighter.hip.y, o.hip.x, o.hip.y) < 460);
        if (!opp) return;
        fighter.useSkillCost('gravityFlip');
        opp.pluginData._gravFlipTimer = 2.4;
        opp.pluginData._gravCeilHit = false;
        opp.pluginData._gravOwner = fighter;
        spawnRing(opp.hip.x, opp.hip.y, '#c084fc', 85, 6);
        spawnPopup(opp.head.x, opp.head.y - 30, '🙃 ĐẢO TRỌNG LỰC!', '#e879f9', 15);
        playSFX('timestop');
      }
    },
  });
})();