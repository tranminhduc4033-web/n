'use strict';

// ================================================================
// SKILL: ẢO GIÁC (-99% Chính xác · Đấm vào không khí 5s)
// ================================================================
(() => {
  Registry.registerModule({
    id: 'illusionDebuffModule',
    onCalcStat(fighter, key, val) {
      if ((fighter.pluginData._illusionTimer || 0) > 0 && key === 'accuracy') {
        return Math.max(1, val * 0.01);
      }
      return val;
    },
    onUpdatePassive(fighter, all, dt) {
      if ((fighter.pluginData._illusionTimer || 0) > 0) {
        fighter.pluginData._illusionTimer = Math.max(0, fighter.pluginData._illusionTimer - dt);
      }
    },
    onUpdateAI(fighter, all, dt) {
      if ((fighter.pluginData._illusionTimer || 0) <= 0 || fighter.dead || fighter.stun > 0 || fighter.absoluteStunTimer > 0) return false;
      if (fighter.godActive || fighter.trueGodActive || fighter.bloodGodActive || fighter.demonKingActive) return false;

      fighter.cooldown = Math.max(0, fighter.cooldown - dt);
      if (fighter.stateTimer > 0) {
        fighter.stateTimer -= dt;
        if (fighter.stateTimer <= 0) { fighter.state = 'RUN'; fighter.cooldown = 0.16; }
        return true;
      }
      const opp = fighter.pickTarget(all);
      fighter.facing = opp ? (opp.hip.x >= fighter.hip.x ? -1 : 1) : (Math.sin(simTime * 5) >= 0 ? 1 : -1);
      fighter.state = 'RUN';
      fighter.commitMode = 'HOLD';
      addV(fighter.hip, fighter.facing * 0.55 * Math.min(2.5, fighter.stat('speed')), 0);
      if (fighter.cooldown <= 0) {
        fighter.startAttack(fighter.pickStyleAttack());
      }
      return true;
    },
    onDrawFighter(ctx, f) {
      if ((f.pluginData._illusionTimer || 0) <= 0 || f.dead) return;
      ctx.save();
      ctx.strokeStyle = '#e879f9';
      ctx.lineWidth = 2;
      for (let k = 0; k < 3; k++) {
        const a = simTime * 5 + k * 2.1;
        ctx.beginPath();
        ctx.arc(f.head.x + Math.cos(a) * 16 * f.scale, f.head.y - f.head.r - 10 + Math.sin(a) * 5, 3.5, 0, 6.283);
        ctx.stroke();
      }
      ctx.restore();
    },
  });

  Registry.registerSkill({
    id: 'illusion',
    name: 'Ảo Giác (-99% CX · Đấm Gió)',
    cat: 'advanced',
    mp: 22,
    cd: 11.0,
    getPowerScore(cfg) {
      return cfg.skills.includes('illusion') ? 34 : 0;
    },
    onUpdatePassive(fighter, all) {
      if (!fighter.skills.has('illusion') || fighter.dead || fighter.stun > 0 || fighter.absoluteStunTimer > 0) return;
      if (fighter.isSkillReady('illusion') && Math.random() < 0.025) {
        const ens = all.filter(o => o !== fighter && !o.dead && !Registry.isFriendly(fighter, o) && !isGodLike(o));
        if (!ens.length) return;
        const tgt = ens[Math.floor(Math.random() * ens.length)];
        if (dist(fighter.hip.x, fighter.hip.y, tgt.hip.x, tgt.hip.y) < 480) {
          fighter.useSkillCost('illusion');
          tgt.pluginData._illusionTimer = 5.0;
          spawnRing(tgt.head.x, tgt.head.y, '#e879f9', 85, 6);
          spawnPopup(tgt.head.x, tgt.head.y - 30, '😵 ẢO GIÁC (-99% CX)!', '#e879f9', 16);
          playSFX('timestop');
        }
      }
    },
  });
})();