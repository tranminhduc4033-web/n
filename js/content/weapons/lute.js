'use strict';

// ================================================================
// WEAPON: ĐÀN (Chỉ để đánh đàn và không có gì khác :))))
// ================================================================
(() => {
  const notes = [];

  function isBlocked(f) {
    return !f || f.dead || f.stun > 0 || f.absoluteStunTimer > 0
      || f.bloodGodActive || f.werewolfActive || f.freezeTimer > 0
      || f.netTimer > 0 || f.vineTimer > 0 || !!f.trappedBy
      || !!f.beingTkBy || !!f.inCocoon || !!f.inIronMaiden
      || f.webSnaredTimer > 0 || f.pinnedWallTimer > 0
      || f.sleepTimer > 0 || f.cryTimer > 0;
  }

  Registry.registerWeapon({
    id: 'lute',
    name: 'Đàn (Chỉ đánh đàn)',
    type: 'ranged',
    range: 999,
    dmg: 0,
    kb: 0,
    cd: 0.75,
    color: '#d97706',
    onStartMatch() {
      notes.length = 0;
    },
    onUpdateAI(fighter, all, dt) {
      if (fighter.weaponId !== 'lute' || isBlocked(fighter)) return false;
      fighter.pluginData._luteCd = Math.max(0, (fighter.pluginData._luteCd || 0) - dt);
      fighter.commitMode = 'HOLD';
      fighter.state = 'RUN';
      if (fighter.pluginData._luteCd <= 0) {
        fighter.pluginData._luteCd = rand(0.55, 0.95);
        const chs = ['♪', '♫', '♩', '♬'];
        const cols = ['#fde047', '#38bdf8', '#fb7185', '#4ade80', '#c084fc'];
        for (let k = 0; k < 2; k++) {
          notes.push({
            x: fighter.rHand.x + rand(-8, 8),
            y: fighter.rHand.y - 6,
            vx: fighter.facing * rand(1.0, 2.6) + rand(-0.6, 0.6),
            vy: rand(-2.8, -1.5),
            ch: chs[Math.floor(Math.random() * chs.length)],
            col: cols[Math.floor(Math.random() * cols.length)],
            life: 1.4,
            sz: rand(15, 22),
          });
        }
        if (Math.random() < 0.75) playSFX('music');
      }
      return true;
    },
    onApplyRagdoll(fighter) {
      if (fighter.weaponId !== 'lute' || isBlocked(fighter)) return false;
      const s = fighter.scale, f = fighter.facing, hx = fighter.hip.x, hy = fighter.hip.y;
      const sy = Math.min(FLOOR, getSurf(hx, hy));
      if (!isGravityRoom) pullY(fighter.hip, sy - fighter.rFoot.r - 54.5 * s, 0.28, 0.34);
      pullRel(fighter.chest, fighter.hip, hx, hy - 34 * s, 0.26, 0.28, 0.45);
      pullRel(fighter.head, fighter.chest, fighter.chest.x + Math.sin(simTime * 5) * 4 * s, fighter.chest.y - 22 * s, 0.26, 0.28, 0.4);
      pullRel(fighter.lHand, fighter.chest, fighter.chest.x + f * 24 * s, fighter.chest.y - 2 * s, 0.28, 0.24, 0.2);
      pullRel(fighter.rHand, fighter.chest, fighter.chest.x + f * 12 * s, fighter.chest.y + 6 * s + Math.sin(simTime * 14) * 8 * s, 0.32, 0.24, 0.2);
      return true;
    },
    onFireRanged() {
      return true;
    },
    onUpdateWorld(dt) {
      for (let i = notes.length - 1; i >= 0; i--) {
        const m = notes[i];
        m.life -= dt;
        m.x += m.vx + Math.sin(simTime * 8 + i) * 0.5;
        m.y += m.vy;
        if (m.life <= 0) notes.splice(i, 1);
      }
    },
    onDrawWorld(ctx) {
      for (const m of notes) {
        ctx.save();
        ctx.globalAlpha = clamp(m.life, 0, 1);
        ctx.font = `900 ${m.sz}px system-ui`;
        ctx.fillStyle = m.col;
        ctx.fillText(m.ch, m.x, m.y);
        ctx.restore();
      }
    },
    onDrawWeapon(ctx, fighter, w, s) {
      ctx.fillStyle = '#b45309';
      ctx.strokeStyle = '#fef3c7';
      ctx.lineWidth = 1.6 * s;
      ctx.beginPath();
      ctx.ellipse(4 * s, 2 * s, 11 * s, 9 * s, -0.2, 0, 6.283);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#451a03';
      ctx.beginPath();
      ctx.arc(4 * s, 2 * s, 3.2 * s, 0, 6.283);
      ctx.fill();

      ctx.fillStyle = '#78350f';
      ctx.fillRect(12 * s, -2 * s, 24 * s, 4 * s);
      ctx.fillStyle = '#f59e0b';
      ctx.fillRect(34 * s, -3.5 * s, 6 * s, 7 * s);

      ctx.strokeStyle = 'rgba(255,255,255,.75)';
      ctx.lineWidth = 0.8 * s;
      ctx.beginPath();
      ctx.moveTo(4 * s, -1.5 * s);
      ctx.lineTo(35 * s, -1.5 * s);
      ctx.moveTo(4 * s, 1.5 * s);
      ctx.lineTo(35 * s, 1.5 * s);
      ctx.stroke();
    },
  });
})();