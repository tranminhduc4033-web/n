'use strict';

// ================================================================
// WEAPON: ĐÈN ÔNG SAO (Cầm đi qua đi lại chỉ để làm màu)
// ================================================================
(() => {
  function isBlocked(f) {
    return !f || f.dead || f.stun > 0 || f.absoluteStunTimer > 0
      || f.bloodGodActive || f.werewolfActive || f.freezeTimer > 0
      || f.netTimer > 0 || f.vineTimer > 0 || !!f.trappedBy
      || !!f.beingTkBy || !!f.inCocoon || !!f.inIronMaiden
      || f.webSnaredTimer > 0 || f.pinnedWallTimer > 0;
  }

  Registry.registerWeapon({
    id: 'starLantern',
    name: 'Đèn Ông Sao',
    type: 'ranged',
    range: 999,
    dmg: 0,
    kb: 0,
    cd: 1.0,
    color: '#ef4444',
    onInitFighter(f) {
      f.pluginData._slDir = f.facing || 1;
      f.pluginData._slTimer = 2.0;
    },
    onUpdateAI(fighter, all, dt) {
      if (fighter.weaponId !== 'starLantern' || isBlocked(fighter)) return false;
      fighter.phase += dt * 8.5 * Math.min(3.5, fighter.stat('speed'));
      const d = fighter.pluginData;
      d._slTimer = (d._slTimer || 0) - dt;
      if (d._slTimer <= 0 || fighter.hip.x < WALL_L + 90 || fighter.hip.x > WALL_R - 90) {
        if (fighter.hip.x < WALL_L + 90) d._slDir = 1;
        else if (fighter.hip.x > WALL_R - 90) d._slDir = -1;
        else d._slDir = -(d._slDir || 1);
        d._slTimer = rand(1.6, 3.0);
      }
      fighter.facing = d._slDir;
      fighter.commitMode = 'HOLD';
      fighter.state = 'RUN';
      addV(fighter.hip, fighter.facing * 0.72 * Math.min(2.2, fighter.stat('speed')), 0);
      if (Math.random() < 0.12) spawnParts(fighter.rHand.x + fighter.facing * 24, fighter.rHand.y - 10, '#fde047', 1, 2.2, 14, 2.2);
      return true;
    },
    onApplyRagdoll(fighter) {
      if (fighter.weaponId !== 'starLantern' || isBlocked(fighter)) return false;
      const s = fighter.scale, f = fighter.facing, hx = fighter.hip.x, hy = fighter.hip.y;
      const sy = Math.min(FLOOR, getSurf(hx, hy));
      if (!isGravityRoom) pullY(fighter.hip, sy - fighter.rFoot.r - 54.5 * s, 0.28, 0.34);
      pullRel(fighter.chest, fighter.hip, hx, hy - 34 * s, 0.26, 0.28, 0.45);
      pullRel(fighter.head, fighter.chest, fighter.chest.x, fighter.chest.y - 22 * s, 0.26, 0.28, 0.4);
      pullRel(fighter.rHand, fighter.chest, fighter.chest.x + f * 30 * s, fighter.chest.y - 14 * s + Math.sin(simTime * 5) * 3 * s, 0.3, 0.24, 0.2);
      const p = fighter.phase * 1.1, str = 14 * s;
      if (fighter.canUse('lLeg')) pullRel(fighter.lFoot, fighter.hip, hx + Math.sin(p) * str, (isGravityRoom ? hy + 53 * s : sy - fighter.lFoot.r) - Math.max(0, Math.cos(p)) * 8 * s, 0.26, 0.24, 0.25);
      if (fighter.canUse('rLeg')) pullRel(fighter.rFoot, fighter.hip, hx + Math.sin(p + Math.PI) * str, (isGravityRoom ? hy + 53 * s : sy - fighter.rFoot.r) - Math.max(0, Math.cos(p + Math.PI)) * 8 * s, 0.26, 0.24, 0.25);
      return true;
    },
    onFireRanged() {
      return true;
    },
    onDrawWeapon(ctx, fighter, w, s) {
      ctx.strokeStyle = '#a16207';
      ctx.lineWidth = 3 * s;
      ctx.beginPath();
      ctx.moveTo(-6 * s, 0);
      ctx.lineTo(28 * s, -8 * s);
      ctx.stroke();

      ctx.save();
      ctx.translate(32 * s, -10 * s);
      ctx.rotate(Math.sin(simTime * 4) * 0.12);
      setGlow(ctx, '#fde047', 16);
      ctx.strokeStyle = '#fbbf24';
      ctx.lineWidth = 2.2 * s;
      ctx.beginPath(); ctx.arc(0, 0, 16 * s, 0, 6.283); ctx.stroke();
      ctx.fillStyle = '#ef4444';
      ctx.beginPath();
      for (let i = 0; i < 10; i++) {
        const a = -Math.PI / 2 + (i * Math.PI) / 5;
        const r = (i % 2 === 0 ? 15 : 6.5) * s;
        if (i === 0) ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
        else ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
      }
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#fef08a';
      ctx.beginPath(); ctx.arc(0, 0, 4 * s, 0, 6.283); ctx.fill();
      ctx.restore();
    },
  });
})();