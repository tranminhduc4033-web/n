'use strict';

// ================================================================
// SKILL: SÓNG THẦN (Cao bằng sàn đấu, cuốn vào góc, Ướt Sũng 10s)
// ================================================================
(() => {
  const waves = [];

  Registry.registerSkill({
    id: 'tsunami',
    name: 'Sóng Thần (Ướt 10s)',
    cat: 'advanced',
    mp: 24,
    cd: 14.0,
    getPowerScore(cfg) {
      return cfg.skills.includes('tsunami') ? 32 : 0;
    },
    onStartMatch() {
      waves.length = 0;
    },
    onUpdatePassive(fighter, all) {
      if (!fighter.skills.has('tsunami') || fighter.dead || fighter.stun > 0 || fighter.absoluteStunTimer > 0) return;
      if (fighter.isSkillReady('tsunami') && all.some(o => o !== fighter && !o.dead && !Registry.isFriendly(fighter, o)) && Math.random() < 0.03) {
        fighter.useSkillCost('tsunami');
        const dir = fighter.hip.x < W / 2 ? 1 : -1;
        waves.push({
          x: dir === 1 ? WALL_L - 120 : WALL_R + 120,
          dir,
          owner: fighter,
          hitSet: new Set(),
          w: 220,
          h: FLOOR - CEIL,
        });
        playSFX('roar');
        shake = Math.max(shake, 16);
        spawnPopup(fighter.head.x, fighter.head.y - 34, '🌊 SÓNG THẦN!!', '#38bdf8', 22);
      }
    },
    onUpdateWorld() {
      for (let i = waves.length - 1; i >= 0; i--) {
        const wv = waves[i];
        wv.x += wv.dir * 16.5;
        for (let hi = hazards.length - 1; hi >= 0; hi--) {
          if (hazards[hi].kind === 'firePuddle' && Math.abs(hazards[hi].x - wv.x) < wv.w * 0.6) hazards.splice(hi, 1);
        }
        for (const w of spiderWebs) if (Math.abs(w.x - wv.x) < wv.w * 0.6) w.burning = false;
        for (const c of cocoons) if (Math.abs(c.x - wv.x) < wv.w * 0.6) c.burning = false;
        for (const nt of nets) if (Math.abs(nt.x - wv.x) < wv.w * 0.6) nt.burning = false;

        for (const f of fighters) {
          if (f === wv.owner || f.dead || Registry.isFriendly(wv.owner, f)) continue;
          if (Math.abs(f.hip.x - wv.x) < wv.w * 0.55) {
            for (const n of f.nodes) addV(n, wv.dir * 5.2, -0.9);
            if (!wv.hitSet.has(f.id)) {
              wv.hitSet.add(f.id);
              f.burnTimer = 0;
              if (!isGodLike(f)) f.wetTimer = 10.0;
              dealDamage(wv.owner, f, Math.max(14, wv.owner.stat('damage') * 1.15), f.chest.x, f.chest.y, wv.dir * 28, -9, true, 'hit', 'ƯỚT SŨNG (10s)!', 'torso', false);
            }
          }
        }
        if (Math.random() < 0.9) spawnParts(wv.x + wv.dir * rand(10, 95), rand(CEIL + 24, FLOOR - 16), '#e0f2fe', 2, 6, 16, 4.5);
        if (wv.x < WALL_L - 260 || wv.x > WALL_R + 260) waves.splice(i, 1);
      }
    },
    onDrawWorld(ctx) {
      for (const wv of waves) {
        const h = FLOOR - CEIL;
        ctx.save();
        ctx.translate(wv.x, FLOOR);
        if (wv.dir === -1) ctx.scale(-1, 1);

        // Thân sóng đại dương khổng lồ cao chạm trần + đỉnh cuộn móc về phía trước
        const g = ctx.createLinearGradient(-130, -h, 110, 0);
        g.addColorStop(0, 'rgba(12,74,110,.82)');
        g.addColorStop(0.55, 'rgba(2,132,199,.86)');
        g.addColorStop(1, 'rgba(125,211,252,.90)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.moveTo(-150, 0);
        ctx.quadraticCurveTo(-130, -h * 0.72, -30, -h * 0.96);
        ctx.quadraticCurveTo(60, -h * 1.04, 112, -h * 0.68);
        ctx.quadraticCurveTo(65, -h * 0.80, 35, -h * 0.62);
        ctx.quadraticCurveTo(10, -h * 0.35, 92, 0);
        ctx.closePath();
        ctx.fill();

        // Bọt trắng cuộn trên đỉnh sóng & vân nước
        ctx.strokeStyle = '#f0f9ff';
        ctx.lineWidth = 6;
        ctx.beginPath();
        ctx.moveTo(-30, -h * 0.96);
        ctx.quadraticCurveTo(60, -h * 1.04, 112, -h * 0.68);
        ctx.stroke();

        ctx.strokeStyle = 'rgba(224,242,254,.55)';
        ctx.lineWidth = 3;
        for (let k = 1; k <= 4; k++) {
          const yy = -h * (k * 0.19);
          ctx.beginPath();
          ctx.moveTo(-110 + k * 14, yy);
          ctx.quadraticCurveTo(-20, yy - 18, 55 - k * 8, yy + 10);
          ctx.stroke();
        }
        ctx.restore();
      }
    },
  });
})();