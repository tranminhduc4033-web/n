'use strict';

// ================================================================
// SKILL: VẤP CỎ (Tự ngã · Quê) & MOONWALK (Đi lùi ngầu lòi)
// ================================================================
(() => {
  Registry.registerSkill({
    id: 'tripGrass',
    name: 'Vấp Cỏ (Tự Ngã · Quê)',
    cat: 'basic',
    group: 'weird',
    mp: 0,
    cd: 999,
    passive: true,
    getPowerScore(cfg) { return cfg.skills.includes('tripGrass') ? -10 : 0; },
    onUpdatePassive(fighter, all, dt) {
      if (koTimer > 0 || winnerText !== '') return;
      if (!fighter.skills.has('tripGrass') || fighter.dead || fighter.stun > 0 || fighter.absoluteStunTimer > 0) return;
      const d = fighter.pluginData;
      d._tripGrassCd = Math.max(0, (d._tripGrassCd === undefined ? 4.5 : d._tripGrassCd) - dt);
      if (d._tripGrassCd <= 0 && fighter.isGrounded() && fighter.state === 'RUN' && Math.random() < 0.03) {
        d._tripGrassCd = rand(6.0, 11.0);
        const f = fighter.facing;
        fighter.stun = 0.85;
        addV(fighter.head, f * 9, 7);
        addV(fighter.chest, f * 7, 5);
        addV(fighter.lFoot, -f * 8, -4);
        addV(fighter.rFoot, -f * 8, -4);
        const loss = Math.max(1, Math.round(fighter.totalMaxHp() * 0.02));
        fighter.parts.head.hp = Math.max(1, fighter.parts.head.hp - loss);
        fighter.hp = Math.max(1, Math.round(fighter.totalHp()));
        fighter.displayHp = fighter.hp;
        playSFX('pan');
        shake = Math.max(shake, 5);
        spawnParts(fighter.head.x, fighter.head.y, '#86efac', 6, 4, 12, 3);
        spawnPopup(fighter.head.x, fighter.head.y - 28, '🌱 VẤP CỎ! QUÊ!', '#fde047', 15);
      }
    },
    getHUDTags(f) { return f.skills.has('tripGrass') ? ' 🌱' : ''; },
  });

  Registry.registerSkill({
    id: 'moonwalk',
    name: 'Moonwalk (Đi Lùi Ngầu)',
    cat: 'basic',
    group: 'weird',
    mp: 0,
    cd: 999,
    passive: true,
    getPowerScore(cfg) { return cfg.skills.includes('moonwalk') ? 10 : 0; },
    onInitFighter(f) {
      f.pluginData._moonwalkTimer = 2.4;
      f.pluginData._moonwalkCd = 6.0;
    },
    onUpdatePassive(fighter, all, dt) {
      if (koTimer > 0 || winnerText !== '') return;
      if (!fighter.skills.has('moonwalk') || fighter.dead || fighter.stun > 0 || fighter.absoluteStunTimer > 0) return;
      const d = fighter.pluginData;
      if (d._moonwalkTimer > 0) { d._moonwalkTimer -= dt; return; }
      d._moonwalkCd = Math.max(0, (d._moonwalkCd || 0) - dt);
      if (d._moonwalkCd <= 0 && fighter.state === 'RUN' && fighter.isGrounded() && Math.random() < 0.015) {
        d._moonwalkCd = rand(8.0, 14.0);
        d._moonwalkTimer = 1.6;
        playSFX('music');
        spawnPopup(fighter.head.x, fighter.head.y - 30, '🕺 MOONWALK!', '#38bdf8', 14);
      }
    },
    onUpdateAI(fighter, all) {
      if (!fighter.skills.has('moonwalk') || fighter.dead || fighter.stun > 0) return false;
      const d = fighter.pluginData;
      if ((d._moonwalkTimer || 0) > 0) {
        const opp = fighter.pickTarget(all);
        if (opp) fighter.facing = opp.hip.x >= fighter.hip.x ? 1 : -1;
        fighter.state = 'RUN';
        fighter.commitMode = 'HOLD';
        addV(fighter.hip, -fighter.facing * 1.3 * Math.min(3.0, fighter.stat('speed')), 0);
        if (Math.random() < 0.3) spawnParts(fighter.rFoot.x, fighter.rFoot.y + 4, '#e0f2fe', 1, 2, 10, 2);
        return true;
      }
      return false;
    },
    onDrawFighter(ctx, f) {
      if (!f.skills.has('moonwalk') || f.dead || (f.pluginData._moonwalkTimer || 0) <= 0) return;
      const s = f.scale;
      ctx.save();
      ctx.fillStyle = '#fef08a';
      for (const ft of [f.lFoot, f.rFoot]) {
        ctx.beginPath(); ctx.arc(ft.x + f.facing * 5 * s, ft.y + 4 * s, 2.8 * s, 0, 6.283); ctx.fill();
      }
      ctx.restore();
    },
    getHUDTags(f) { return f.skills.has('moonwalk') ? ' 🕺' : ''; },
  });
})();