'use strict';

(() => {
  let transferring = false;

  Registry.registerSkill({
    id: 'voodooLink',
    name: 'Dây Thế Thân (Chia 50% Dame)',
    cat: 'basic',
    mp: 20,
    cd: 13.0,
    getPowerScore(cfg) { return cfg.skills.includes('voodooLink') ? 30 : 0; },
    onUpdatePassive(fighter, all, dt) {
      const d = fighter.pluginData;
      if ((d._voodooTimer || 0) > 0) {
        d._voodooTimer = Math.max(0, d._voodooTimer - dt);
        if (!d._voodooTgt || d._voodooTgt.dead || fighter.dead) d._voodooTimer = 0;
      }
      if (!fighter.skills.has('voodooLink') || fighter.dead || fighter.stun > 0 || fighter.absoluteStunTimer > 0) return;
      if (fighter.isSkillReady('voodooLink') && (d._voodooTimer || 0) <= 0 && Math.random() < 0.025) {
        const opp = all.find(o => o !== fighter && !o.dead && !Registry.isFriendly(fighter, o) && !isGodLike(o) && dist(fighter.hip.x, fighter.hip.y, o.hip.x, o.hip.y) < 480);
        if (!opp) return;
        fighter.useSkillCost('voodooLink');
        d._voodooTgt = opp;
        d._voodooTimer = 6.0;
        spawnRing(opp.chest.x, opp.chest.y, '#ef4444', 75, 5);
        spawnPopup(opp.head.x, opp.head.y - 28, '🩸 NỐI DÂY THẾ THÂN (6s)!', '#fca5a5', 14);
        playSFX('blood');
      }
    },
    onIncomingDamage(atk, def, ctx) {
      if (transferring || ctx.phase !== 'scale' || !def || !def.pluginData) return false;
      const d = def.pluginData;
      if ((d._voodooTimer || 0) > 0 && d._voodooTgt && !d._voodooTgt.dead && !ctx.isDot) {
        const shared = ctx.dmg * 0.5;
        ctx.dmg *= 0.5;
        transferring = true;
        try {
          dealDamage(def, d._voodooTgt, shared, d._voodooTgt.chest.x, d._voodooTgt.chest.y, 0, -2, false, 'blood', 'THẾ THÂN!', 'torso', false, false, true, false, false, true);
        } finally {
          transferring = false;
        }
      }
      return false;
    },
    onDrawWorld(ctx) {
      ctx.save();
      ctx.strokeStyle = 'rgba(239,68,68,.75)';
      ctx.lineWidth = 2.6;
      ctx.setLineDash([6, 4]);
      for (const f of fighters) {
        const d = f.pluginData;
        if (!f.dead && d && (d._voodooTimer || 0) > 0 && d._voodooTgt && !d._voodooTgt.dead) {
          ctx.beginPath(); ctx.moveTo(f.chest.x, f.chest.y); ctx.lineTo(d._voodooTgt.chest.x, d._voodooTgt.chest.y); ctx.stroke();
        }
      }
      ctx.setLineDash([]);
      ctx.restore();
    },
  });
})();