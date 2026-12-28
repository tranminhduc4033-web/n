'use strict';

(() => {
  const shots = [];

  function isWolf(f) {
    return !!(f && (f.werewolfActive || (f.pluginData && f.pluginData._msTransformed)));
  }

  function breakOneWolfLimb(atk, def) {
    if (!def || def.dead || def.pixelTimer > 0) return null;
    const limbs = ['lArm', 'rArm', 'lLeg', 'rLeg'].filter(pk => !def.parts[pk].broken && def.parts[pk].hp > 0);
    if (limbs.length) {
      const pk = limbs[Math.floor(Math.random() * limbs.length)];
      const lost = def.parts[pk].hp;
      def.parts[pk].hp = 0;
      def.parts[pk].broken = true;
      def.hp = Math.max(0, Math.round(def.totalHp()));
      if (atk && atk.matchStats) { atk.matchStats.dmgDealt += lost; atk.matchStats.limbsBroken++; }
      if (def.matchStats) def.matchStats.dmgTaken += lost;
      const anc = def.partAnchor(pk);
      spawnArmorShards(anc.x, anc.y, '#f8fafc', 8);
      spawnRing(anc.x, anc.y, '#e2e8f0', 70, 5);
      return pk;
    }
    const vitals = ['torso', 'head'].filter(pk => def.parts[pk].hp > 0);
    if (vitals.length) {
      const pk = vitals[Math.floor(Math.random() * vitals.length)];
      const lost = Math.max(12, def.parts[pk].max * 0.35);
      def.parts[pk].hp = Math.max(0, def.parts[pk].hp - lost);
      def.hp = Math.max(0, Math.round(def.totalHp()));
      if (atk && atk.matchStats) atk.matchStats.dmgDealt += lost;
      if (def.matchStats) def.matchStats.dmgTaken += lost;
      return pk;
    }
    return null;
  }

  // Backup module nếu người chơi chỉ dùng Lục Bạc mà không mang skill Đạn Bạc
  Registry.registerModule({
    id: 'silverPistolVictimModule',
    onUpdatePassive(f, all, dt) {
      const d = f.pluginData;
      if (d._svTickTime === simTime) return;
      d._svTickTime = simTime;
      if ((d._silverBurnTimer || 0) > 0) {
        d._silverBurnTimer = Math.max(0, d._silverBurnTimer - dt);
        if (!f.dead && Math.random() < 0.28) spawnParts(f.chest.x + rand(-10, 10), f.chest.y + rand(-10, 10), '#f8fafc', 1, 2, 14, 2.5);
      }
      if ((d._silverParalyze || 0) > 0) {
        d._silverParalyze = Math.max(0, d._silverParalyze - dt);
        if (!f.dead && Math.random() < 0.38) spawnParts(f.chest.x + rand(-14, 14), f.chest.y, '#e2e8f0', 1, 2.5, 16, 3);
      }
    },
    onUpdateAI(f) {
      if ((f.pluginData._silverParalyze || 0) > 0 && !f.dead) {
        f.commitMode = 'HOLD';
        return true;
      }
      return false;
    },
    onApplyRagdoll(f) {
      if ((f.pluginData._silverParalyze || 0) <= 0 || f.dead) return false;
      const s = f.scale, sy = Math.min(FLOOR, getSurf(f.hip.x, f.hip.y));
      const jx = Math.sin(simTime * 36) * 2.5 * s;
      pullW(f.hip, f.hip.x + jx, sy - 9 * s, 0.24, 0.28);
      pullW(f.chest, f.hip.x - f.facing * 30 * s + jx, sy - 9 * s, 0.24, 0.28);
      pullW(f.head, f.chest.x - f.facing * 18 * s, sy - 11 * s, 0.24, 0.28);
      pullW(f.lFoot, f.hip.x + f.facing * 36 * s, sy - 6 * s, 0.2, 0.25);
      pullW(f.rFoot, f.hip.x + f.facing * 42 * s, sy - 6 * s, 0.2, 0.25);
      return true;
    },
  });

  Registry.registerWeapon({
    id: 'silverPistol',
    name: 'Lục Bạc (Bắn Bay Chi Sói)',
    type: 'ranged',
    range: 480,
    dmg: 1.15,
    kb: 0.90,
    cd: 0.58,
    recoil: 4.0,
    color: '#e2e8f0',
    onStartMatch() {
      shots.length = 0;
    },
    onFireRanged(fighter, opp) {
      const aimHead = fighter.assassinStealth;
      const tx = aimHead ? opp.head.x : opp.chest.x;
      const ty = aimHead ? opp.head.y : opp.chest.y;
      const spread = (1 - clamp(fighter.stat('accuracy') + 12, 12, 100) / 100) * 0.22;
      const a = Math.atan2(ty - fighter.rHand.y, tx - fighter.rHand.x) + (aimHead ? 0 : rand(-spread, spread));
      const mx = fighter.rHand.x + Math.cos(a) * 20;
      const my = fighter.rHand.y + Math.sin(a) * 20;
      let dmg = fighter.stat('damage') * 1.15 * (fighter.weaponUpgraded ? 3 : 1);
      if (fighter.assassinStealth && fighter.skills.has('assassin')) {
        fighter.assassinStealth = false;
        fighter.timeSinceHit = 0;
        dmg *= 2;
      }
      shots.push({
        x: mx, y: my,
        vx: Math.cos(a) * 24, vy: Math.sin(a) * 24,
        owner: fighter,
        target: opp,
        life: 1.9,
        r: 4.5,
        dmg,
        trail: [],
      });
      playSFX('gun');
      spawnSparks(mx, my, Math.cos(a), Math.sin(a), '#f8fafc', 7, 8);
      if (!fighter.ridingDragon) {
        for (const n of fighter.nodes) addV(n, -Math.cos(a) * 2.2, -Math.sin(a) * 1.8);
      }
      fighter.weaponCd = 0.58 / Math.max(0.5, fighter.stat('attackSpeed'));
      return true;
    },
    onUpdateWorld(dt) {
      for (let i = shots.length - 1; i >= 0; i--) {
        const s = shots[i];
        s.life -= dt;
        // Bám nhẹ hướng về phía Sói nếu mục tiêu là Sói
        if (s.target && !s.target.dead && isWolf(s.target)) {
          const sp = Math.hypot(s.vx, s.vy) || 24;
          const ta = Math.atan2(s.target.chest.y - s.y, s.target.chest.x - s.x);
          const ca = Math.atan2(s.vy, s.vx);
          let df = ta - ca;
          while (df > Math.PI) df -= 6.283;
          while (df < -Math.PI) df += 6.283;
          const na = ca + clamp(df, -0.05, 0.05);
          s.vx = Math.cos(na) * sp;
          s.vy = Math.sin(na) * sp;
        }
        s.x += s.vx;
        s.y += s.vy;
        s.trail.push({ x: s.x, y: s.y });
        if (s.trail.length > 7) s.trail.shift();

        let hit = false;
        for (const f of fighters) {
          if (f === s.owner || f.dead || Registry.isFriendly(s.owner, f)) continue;
          if (dist(s.x, s.y, f.chest.x, f.chest.y) < 25 * f.scale + s.r || dist(s.x, s.y, f.head.x, f.head.y) < f.head.r + s.r) {
            hit = true;
            const wolf = isWolf(f);
            const finalDmg = wolf ? s.dmg * 2.5 : s.dmg;
            const ok = dealDamage(s.owner, f, finalDmg, s.x, s.y, Math.sign(s.vx) * (wolf ? 12 : 8), wolf ? -4 : -2, wolf, wolf ? 'shatter' : 'hit', wolf ? '🥈 LỤC BẠC!' : null, null, true, false, wolf);
            if (ok && !f.dead && wolf) {
              const brokenPk = breakOneWolfLimb(s.owner, f);
              f.pluginData._silverParalyze = 3.0;
              f.pluginData._silverBurnTimer = 5.0;
              f.pluginData._msMaulTimer = 0;
              f.pluginData._msMaulTarget = null;
              f.wolfMaulTimer = 0;
              f.wolfMaulTarget = null;
              playSFX('shatter');
              shake = Math.max(shake, 11);
              spawnPopup(f.head.x, f.head.y - 34, brokenPk ? `BAY ${PART_LABELS[brokenPk].toUpperCase()} · LIỆT 3s!` : 'LIỆT ĐẠN BẠC 3s!', '#f8fafc', 16);
              checkDeathOrAnime(f);
            }
            break;
          }
        }
        if (!hit) {
          for (const dr of dragons) {
            if (!dr.dead && dr.owner !== s.owner && !Registry.isFriendly(s.owner, dr.owner) && dist(s.x, s.y, dr.x, dr.y) < 76) {
              dr.takeDamage(s.dmg, s.owner, s.x, s.y, true); hit = true; break;
            }
          }
        }
        if (!hit) {
          for (const pt of Registry.getActivePets()) {
            if (!pt.dead && pt.owner !== s.owner && !Registry.isFriendly(s.owner, pt.owner) && dist(s.x, s.y, pt.x, pt.y) < 62 && typeof pt.takeDamage === 'function') {
              pt.takeDamage(s.dmg, s.owner, s.x, s.y, true); hit = true; break;
            }
          }
        }
        const sy = getSurf(s.x, s.y);
        if (hit || s.life <= 0 || s.x < WALL_L || s.x > WALL_R || s.y < CEIL || (!isGravityRoom && s.y >= sy - 3)) {
          if (!hit) spawnSparks(s.x, s.y, -Math.sign(s.vx), -0.5, '#f8fafc', 5, 6);
          shots.splice(i, 1);
        }
      }
    },
    onDrawWorld(ctx) {
      for (const s of shots) {
        ctx.save();
        if (s.trail.length > 1) {
          ctx.strokeStyle = 'rgba(226,232,240,.75)';
          ctx.lineWidth = 3.5;
          ctx.beginPath();
          ctx.moveTo(s.trail[0].x, s.trail[0].y);
          for (const pt of s.trail) ctx.lineTo(pt.x, pt.y);
          ctx.stroke();
        }
        setGlow(ctx, '#f8fafc', 14);
        ctx.fillStyle = '#ffffff';
        ctx.beginPath(); ctx.arc(s.x, s.y, s.r, 0, 6.283); ctx.fill();
        ctx.restore();
      }
    },
    onDrawWeapon(ctx, fighter, w, s) {
      setGlow(ctx, '#e2e8f0', 10);
      ctx.fillStyle = '#e2e8f0';
      ctx.strokeStyle = '#64748b';
      ctx.lineWidth = 1.4 * s;
      ctx.fillRect(0, -5.5 * s, 21 * s, 6.5 * s);
      ctx.strokeRect(0, -5.5 * s, 21 * s, 6.5 * s);
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(0, 0.5 * s, 6.5 * s, 10.5 * s);
      ctx.fillStyle = '#38bdf8';
      ctx.fillRect(5 * s, -3.8 * s, 9 * s, 2 * s);
    },
  });
})();