'use strict';

// ================================================================
// SKILL: VẤP CỎ (Tự ngã · Quê) & MOONWALK (Đi lùi ngầu lòi)
// ================================================================
(() => {
  Registry.registerSkill({
    id: 'tripGrass',
    name: 'Vấp Cỏ',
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
    name: 'Moonwalk',
    cat: 'basic',
    group: 'weird',
    mp: 0,
    cd: 999,
    passive: true,
    getPowerScore(cfg) { return cfg.skills.includes('moonwalk') ? 10 : 0; },
    onInitFighter(f) {
      f.pluginData._mwActive = true;
      f.pluginData._mwDir = f.facing || 1;
      f.pluginData._mwCd = 0;
    },
    onHit(atk, def, dmg, info) {
      if (def && def.skills && def.skills.has('moonwalk') && dmg > 0 && !(info && info.isDot)) {
        if (def.pluginData._mwActive) {
          def.pluginData._mwActive = false;
          def.pluginData._mwCd = 10.0;
        }
      }
    },
    onUpdatePassive(f, all, dt) {
      if (koTimer > 0 || winnerText !== '' || !f.skills.has('moonwalk') || f.dead) return;
      const d = f.pluginData;
      if (!d._mwActive && f.stun <= 0 && f.absoluteStunTimer <= 0) {
        d._mwCd = Math.max(0, (d._mwCd || 0) - dt);
        if (d._mwCd <= 0 && f.isGrounded()) {
          d._mwActive = true;
          d._mwDir = f.hip.x > W / 2 ? 1 : -1;
          playSFX('music');
          spawnPopup(f.head.x, f.head.y - 30, '🕺 MOONWALK!', '#38bdf8', 14);
        }
      }
    },
    onUpdateAI(f, all, dt) {
      if (!f.skills.has('moonwalk') || f.dead || f.stun > 0 || f.absoluteStunTimer > 0 || isGravityRoom) return false;
      const d = f.pluginData;
      if (!d._mwActive) return false;
      if (f.hip.x <= WALL_L + 85 && d._mwDir === 1) d._mwDir = -1;
      else if (f.hip.x >= WALL_R - 85 && d._mwDir === -1) d._mwDir = 1;
      f.facing = d._mwDir;
      f.state = 'RUN';
      f.commitMode = 'HOLD';
      addV(f.hip, -d._mwDir * 0.85, 0);
      return true;
    },
    onApplyRagdoll(f) {
      const d = f.pluginData;
      if (!f.skills.has('moonwalk') || f.dead || f.stun > 0 || !d._mwActive || isGravityRoom) return false;
      const s = f.scale, dir = d._mwDir || f.facing, hx = f.hip.x, hy = f.hip.y;
      const sy = Math.min(FLOOR, getSurf(hx, hy));
      pullY(f.hip, sy - f.rFoot.r - 52 * s, 0.28, 0.30);
      pullRel(f.chest, f.hip, hx + dir * 7 * s, hy - 33 * s, 0.24, 0.24, 0.3);
      pullRel(f.head, f.chest, f.chest.x + dir * 5 * s, f.chest.y - 21 * s, 0.24, 0.24, 0.25);
      if (f.canUse('rArm')) pullRel(f.rHand, f.chest, f.head.x + dir * 8 * s, f.head.y - 6 * s, 0.26, 0.22, 0.14);
      if (f.canUse('lArm')) pullRel(f.lHand, f.chest, hx - dir * 12 * s, hy + 4 * s, 0.22, 0.22, 0.12);

      const cy = (simTime * 2.6) % 2;
      const p1 = cy < 1 ? cy : (cy - 1);
      const slideX = dir * (14 - p1 * 34) * s;
      const tipX = dir * 10 * s;
      const fy = sy - f.rFoot.r;
      if (cy < 1) {
        if (f.canUse('lLeg')) pullW(f.lFoot, hx + slideX, fy, 0.28, 0.24);
        if (f.canUse('rLeg')) {
          pullRel(f.rKnee, f.hip, hx + dir * 14 * s, hy + 22 * s, 0.24, 0.22, 0.12);
          pullW(f.rFoot, hx + tipX, fy - 4 * s, 0.28, 0.24);
        }
      } else {
        if (f.canUse('rLeg')) pullW(f.rFoot, hx + slideX, fy, 0.28, 0.24);
        if (f.canUse('lLeg')) {
          pullRel(f.lKnee, f.hip, hx + dir * 14 * s, hy + 22 * s, 0.24, 0.22, 0.12);
          pullW(f.lFoot, hx + tipX, fy - 4 * s, 0.28, 0.24);
        }
      }
      return true;
    },
    onDrawFighter(ctx, f) {
      if (!f.skills.has('moonwalk') || f.dead || !f.pluginData._mwActive || f.voidDead) return;
      const s = f.scale, dir = f.pluginData._mwDir || f.facing;
      ctx.save();
      ctx.translate(f.head.x, f.head.y - f.head.r * 0.72);
      ctx.rotate(dir * 0.14);
      ctx.fillStyle = '#0f172a'; ctx.strokeStyle = '#f8fafc'; ctx.lineWidth = 1.4 * s;
      ctx.beginPath(); ctx.ellipse(0, 0, 17 * s, 3.2 * s, 0, 0, 6.283); ctx.fill(); ctx.stroke();
      ctx.fillRect(-9 * s, -11 * s, 18 * s, 10 * s);
      ctx.fillStyle = '#f8fafc'; ctx.fillRect(-9 * s, -3 * s, 18 * s, 2 * s);
      ctx.restore();
      ctx.save();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath(); ctx.arc(f.rHand.x, f.rHand.y, 4.5 * s, 0, 6.283); ctx.fill();
      ctx.restore();
    },
    getHUDTags(f) { return f.skills.has('moonwalk') ? ' 🕺' : ''; },
  });
})();