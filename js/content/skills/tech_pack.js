'use strict';

(() => {
  const empWaves = [];
  const missiles = [];

  // Module vô hiệu hóa giáp công nghệ khi dính EMP
  Registry.registerModule({
    id: 'empDisableModule',
    onUpdatePassive(f, all, dt) {
      const d = f.pluginData;
      if ((d._empDisabled || 0) > 0) {
        d._empDisabled = Math.max(0, d._empDisabled - dt);
        f.isJetpackFlying = false;
        f.isHovering = false;
        if (d._empDisabled <= 0 && d._empSavedParts) {
          for (const pk of d._empSavedParts) {
            if (f.armor[pk] && f.armor[pk].dur > 0) f.armor[pk].assembled = true;
          }
          d._empSavedParts = null;
          spawnPopup(f.head.x, f.head.y - 24, 'KHÔI PHỤC GIÁP!', '#7dd3fc', 12);
        }
      }
    },
  });

  // 1. Bom EMP (Tắt giáp Công Nghệ 5s · Khắc Người Sắt · Giật nổ kẻ Ướt Sũng)
  Registry.registerSkill({
    id: 'empBomb',
    name: 'Bom EMP',
    cat: 'advanced',
    group: 'tech',
    mp: 24,
    cd: 12.0,
    getPowerScore(cfg) { return cfg.skills.includes('empBomb') ? 350 : 0; },
    onStartMatch() { empWaves.length = 0; missiles.length = 0; },
    onUpdatePassive(f, all) {
      if (!f.skills.has('empBomb') || f.dead || koTimer > 0 || winnerText !== '') return;
      if (f.stun > 0 || f.absoluteStunTimer > 0) return;
      if (f.isSkillReady('empBomb') && Math.random() < 0.025) {
        const opp = f.pickTarget(all);
        if (!opp || opp.dead || dist(f.hip.x, f.hip.y, opp.hip.x, opp.hip.y) > 420) return;
        f.useSkillCost('empBomb');
        const ex = f.chest.x, ey = f.chest.y;
        empWaves.push({ x: ex, y: ey, r: 20, maxR: 320, life: 0.45 });
        playSFX('repulsor');
        shake = Math.max(shake, 10);
        spawnPopup(f.head.x, f.head.y - 34, '⚡ XUNG EMP!!', '#38bdf8', 18);

        for (const o of all) {
          if (o === f || o.dead || Registry.isFriendly(f, o)) continue;
          if (dist(ex, ey, o.chest.x, o.chest.y) < 320) {
            // Tắt Giáp Ironman / Phản Lực / Năng Lượng 5s
            const techArmors = PART_KEYS.filter(pk => ['ironman', 'jetpack', 'energy'].includes(o.armor[pk].id) && o.armor[pk].dur > 0 && o.armor[pk].assembled);
            if (techArmors.length) {
              o.pluginData._empDisabled = 5.0;
              o.pluginData._empSavedParts = [...(o.pluginData._empSavedParts || []), ...techArmors];
              for (const pk of techArmors) o.armor[pk].assembled = false;
              spawnPopup(o.head.x, o.head.y - 42, '⚡ CHẬP TẮT GIÁP (5s)!', '#38bdf8', 15);
            }
            // Phá Xe Máy nếu đang phóng
            if (o.pluginData._moto) {
              o.pluginData._moto = null;
              explodeAt(o.hip.x, o.hip.y, f, 90, 20, 12, '#38bdf8', false);
            }
            const ironMult = o.skills.has('ironBody') ? 2.5 : 1.0;
            dealDamage(f, o, f.stat('damage') * 1.15 * ironMult, o.chest.x, o.chest.y, 0, -4, true, 'stun', ironMult > 1 ? '⚡ CHẬP NGƯỜI SẮT ×2.5!' : '⚡ NHIỄU EMP!', 'torso', false, false, true);
          }
        }
        // Phá hủy Drone địch trong tầm EMP
        for (const pt of Registry.getActivePets()) {
          if (!pt.dead && pt.isDrone && pt.owner !== f && !Registry.isFriendly(f, pt.owner) && dist(ex, ey, pt.x, pt.y) < 340) {
            pt.takeDamage(99999, f, pt.x, pt.y, true);
          }
        }
      }
    },
    onUpdateWorld(dt) {
      for (let i = empWaves.length - 1; i >= 0; i--) {
        const w = empWaves[i];
        w.life -= dt;
        w.r += (w.maxR - w.r) * (1 - Math.exp(-18 * dt));
        if (w.life <= 0) empWaves.splice(i, 1);
      }
    },
    onDrawWorld(ctx) {
      for (let i = empWaves.length - 1; i >= 0; i--) {
        const w = empWaves[i];
        ctx.save();
        ctx.globalAlpha = clamp(w.life * 2.2, 0, 1);
        ctx.strokeStyle = '#38bdf8';
        ctx.lineWidth = 5;
        ctx.beginPath(); ctx.arc(w.x, w.y, w.r, 0, 6.283); ctx.stroke();
        ctx.restore();
      }
    },
  });

  // 2. Tên Lửa Tầm Nhiệt (Khóa kẻ đang Cháy / Bay Jetpack / Rồng Lửa)
  Registry.registerSkill({
    id: 'homingMissile',
    name: 'Tên Lửa Tầm Nhiệt',
    cat: 'advanced',
    group: 'tech',
    mp: 24,
    cd: 9.0,
    getPowerScore(cfg) { return cfg.skills.includes('homingMissile') ? 420 : 0; },
    onUpdatePassive(f, all) {
      if (!f.skills.has('homingMissile') || f.dead || koTimer > 0 || winnerText !== '') return;
      if (f.stun > 0 || f.absoluteStunTimer > 0) return;
      if (f.isSkillReady('homingMissile') && Math.random() < 0.025) {
        const ens = all.filter(o => o !== f && !o.dead && !Registry.isFriendly(f, o));
        if (!ens.length) return;
        // Ưu tiên mục tiêu tỏa nhiệt mạnh: Đang cháy, Đang bay Jetpack/Ironman, hoặc Rồng Lửa
        ens.sort((a, b) => {
          const score = t => (t.burnTimer > 0 ? 100 : 0) + (t.isJetpackFlying || t.isHovering ? 60 : 0) + ((t.pluginData._oiledTimer || 0) > 0 ? 40 : 0);
          return score(b) - score(a);
        });
        const fireDr = dragons.find(d => !d.dead && d.elem === 'fire' && d.owner !== f && !Registry.isFriendly(f, d.owner));
        const tgt = (fireDr && ens[0].burnTimer <= 0) ? { isDragon: true, ref: fireDr } : { isDragon: false, ref: ens[0] };
        f.useSkillCost('homingMissile');
        missiles.push({ x: f.chest.x, y: f.chest.y - 24, vx: f.facing * 5, vy: -11, owner: f, tgt, life: 3.2, dmg: Math.max(24, f.stat('damage') * 1.75), trail: [] });
        playSFX('shotgun');
        spawnPopup(f.head.x, f.head.y - 28, '🚀 TÊN LỬA TẦM NHIỆT!', '#fb923c', 14);
      }
    },
    onUpdateWorld(dt) {
      for (let i = missiles.length - 1; i >= 0; i--) {
        const m = missiles[i];
        m.life -= dt;
        const r = m.tgt && m.tgt.ref;
        if (r && !r.dead) {
          const tx = m.tgt.isDragon ? r.x : r.chest.x;
          const ty = m.tgt.isDragon ? r.y : r.chest.y;
          const ta = Math.atan2(ty - m.y, tx - m.x);
          const ca = Math.atan2(m.vy, m.vx);
          let df = ta - ca;
          while (df > Math.PI) df -= 6.283;
          while (df < -Math.PI) df += 6.283;
          const na = ca + clamp(df, -0.14, 0.14);
          m.vx = Math.cos(na) * 14.5; m.vy = Math.sin(na) * 14.5;
        }
        m.x += m.vx; m.y += m.vy;
        m.trail.push({ x: m.x, y: m.y });
        if (m.trail.length > 8) m.trail.shift();

        let boom = false;
        for (const f of fighters) {
          if (f === m.owner || f.dead || Registry.isFriendly(m.owner, f)) continue;
          if (dist(m.x, m.y, f.chest.x, f.chest.y) < 30 * f.scale) { boom = true; break; }
        }
        if (!boom) {
          for (const d of dragons) if (!d.dead && d.owner !== m.owner && !Registry.isFriendly(m.owner, d.owner) && dist(m.x, m.y, d.x, d.y) < 64) { boom = true; break; }
        }
        if (boom || m.life <= 0 || m.x < WALL_L || m.x > WALL_R || m.y < CEIL || (!isGravityRoom && m.y > FLOOR - 6)) {
          explodeAt(m.x, m.y, m.owner, 105, m.dmg, 15, '#f97316', true);
          missiles.splice(i, 1);
        }
      }
    },
    onDrawWorld(ctx) {
      for (const m of missiles) {
        ctx.save();
        if (m.trail.length > 1) {
          ctx.strokeStyle = 'rgba(251,146,60,.7)'; ctx.lineWidth = 4;
          ctx.beginPath(); ctx.moveTo(m.trail[0].x, m.trail[0].y);
          for (const p of m.trail) ctx.lineTo(p.x, p.y); ctx.stroke();
        }
        ctx.translate(m.x, m.y); ctx.rotate(Math.atan2(m.vy, m.vx));
        ctx.fillStyle = '#e2e8f0'; ctx.fillRect(-10, -3.5, 16, 7);
        ctx.fillStyle = '#ef4444'; ctx.beginPath(); ctx.moveTo(6, -3.5); ctx.lineTo(13, 0); ctx.lineTo(6, 3.5); ctx.fill();
        ctx.restore();
      }
    },
  });
})();
