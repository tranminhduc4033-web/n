'use strict';

(() => {
  function doRewind(f) {
    const d = f.pluginData;
    const snap = d._rewindHist && d._rewindHist[0];
    if (!snap) return false;
    f.useSkillCost('timeRewind');
    f.dead = false; f.stun = 0; f.freezeTimer = 0; f.burnTimer = 0; f.bleedTimer = 0;
    f.shiftPosition(snap.x - f.hip.x, snap.y - f.hip.y);
    for (const pk of PART_KEYS) {
      f.parts[pk].hp = Math.max(f.parts[pk].hp, snap.parts[pk].hp);
      if (snap.parts[pk].hp > 0) f.parts[pk].broken = snap.parts[pk].broken;
    }
    f.hp = Math.max(1, Math.round(f.totalHp()));
    f.displayHp = f.hp;
    f.invulnTimer = Math.max(f.invulnTimer, 0.8);
    spawnRing(f.hip.x, f.hip.y, '#38bdf8', 150, 9);
    spawnPopup(f.head.x, f.head.y - 34, '⏪ TUA NGƯỢC THỜI GIAN!', '#7dd3fc', 18);
    playSFX('timestop');
    return true;
  }

  Registry.registerSkill({
    id: 'timeRewind',
    name: 'Tua Ngược Thời Gian (4s Trước)',
    cat: 'advanced',
    mp: 28,
    cd: 18.0,
    getPowerScore(cfg) { return cfg.skills.includes('timeRewind') ? 42 : 0; },
    onInitFighter(f) {
      f.pluginData._rewindHist = [];
      f.pluginData._rewindTick = 0;
    },
    onUpdatePassive(fighter, all, dt) {
      if (!fighter.skills.has('timeRewind') || fighter.dead) return;
      const d = fighter.pluginData;
      d._rewindTick = (d._rewindTick || 0) - dt;
      if (d._rewindTick <= 0) {
        d._rewindTick = 0.5;
        const parts = {};
        for (const pk of PART_KEYS) parts[pk] = { hp: fighter.parts[pk].hp, broken: fighter.parts[pk].broken };
        d._rewindHist.push({ x: fighter.hip.x, y: fighter.hip.y, hp: fighter.hp, parts });
        if (d._rewindHist.length > 9) d._rewindHist.shift();
      }
      if (fighter.hp < fighter.totalMaxHp() * 0.25 && fighter.isSkillReady('timeRewind') && d._rewindHist.length >= 2 && d._rewindHist[0].hp > fighter.hp + fighter.totalMaxHp() * 0.15) {
        doRewind(fighter);
      }
    },
    onDeath(victim) {
      if (victim.skills.has('timeRewind') && victim.isSkillReady('timeRewind') && victim.pluginData._rewindHist && victim.pluginData._rewindHist.length >= 2) {
        return doRewind(victim);
      }
      return false;
    },
    getHUDTags(f) {
      return f.skills.has('timeRewind') ? ' ⏪' : '';
    },
  });
})();