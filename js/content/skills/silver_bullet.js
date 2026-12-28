'use strict';

(() => {
  const silverShots = [];
  const GUN_IDS = new Set(['pistol', 'shotgun', 'rifle', 'bazooka', 'shrinkGun', 'glueGun']);

  function isWolf(f) {
    return !!(f && (f.werewolfActive || (f.pluginData && f.pluginData._msTransformed)));
  }

  Registry.registerModule({
    id: 'silverBulletVictimModule',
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

  Registry.registerSkill({
    id: 'silverBullet',
    name: 'Đạn Bạc (Súng · Tê Liệt Ma Sói)',
    cat: 'advanced',
    group: 'tech',
    mp: 0,
    cd: 999,
    passive: true,
    onStartMatch() {
      silverShots.length = 0;
    },
    onUpdateWorld(dt) {
      for (let i = projectiles.length - 1; i >= 0; i--) {
        const pr = projectiles[i];
        if (pr._svChecked) continue;
        pr._svChecked = true;
        const own = pr.owner;
        if (!own || !own.skills || !own.skills.has('silverBullet')) continue;
        if (!GUN_IDS.has(own.weaponId)) continue;
        if (!['bullet', 'rocket', 'shrinkRay', 'glue'].includes(pr.kind)) continue;

        const chance = own.weaponId === 'shotgun' ? 0.30 : 0.50;
        if (Math.random() < chance) {
          projectiles.splice(i, 1);
          const wolfTgt = fighters.find(f => f !== own && !f.dead && !Registry.isFriendly(own, f) && isWolf(f));
          silverShots.push({
            x: pr.x, y: pr.y,
            vx: pr.vx * 1.2, vy: pr.vy * 1.2,
            owner: own,
            target: wolfTgt || null,
            life: pr.life + 0.5,
            r: Math.max(6, pr.r + 2),
            dmg: Math.max(12, pr.dmg * 1.6),
            trail: [],
          });
          spawnPopup(own.rHand.x, own.rHand.y - 24, '🥈 ĐẠN BẠC!', '#f8fafc', 13);
        }
      }

      for (let i = silverShots.length - 1; i >= 0; i--) {
        const s = silverShots[i];
        s.life -= dt;
        // Bám nhẹ hướng vào Ma Sói để súng accuracy thấp vẫn có cơ hội trúng
        if (s.target && !s.target.dead) {
          const sp = Math.hypot(s.vx, s.vy) || 22;
          const ta = Math.atan2(s.target.chest.y - s.y, s.target.chest.x - s.x);
          const ca = Math.atan2(s.vy, s.vx);
          let df = ta - ca;
          while (df > Math.PI) df -= 6.283;
          while (df < -Math.PI) df += 6.283;
          const na = ca + clamp(df, -0.07, 0.07);
          s.vx = Math.cos(na) * sp;
          s.vy = Math.sin(na) * sp;
        }
        s.x += s.vx;
        s.y += s.vy;
        s.trail.push({ x: s.x, y: s.y });
        if (s.trail.length > 8) s.trail.shift();

        let hit = false;
        for (const f of fighters) {
          if (f === s.owner || f.dead || Registry.isFriendly(s.owner, f)) continue;
          if (dist(s.x, s.y, f.chest.x, f.chest.y) < 28 * f.scale + s.r || dist(s.x, s.y, f.head.x, f.head.y) < f.head.r + s.r) {
            hit = true;
            const wolf = isWolf(f);
            const finalDmg = wolf ? Math.max(s.dmg * 2.8, f.totalMaxHp() * 0.10) : s.dmg;
            const ok = dealDamage(s.owner, f, finalDmg, s.x, s.y, Math.sign(s.vx) * 14, -5, true, 'shatter', wolf ? '🥈 BẮN HẠ SÓI!' : '🥈 ĐẠN BẠC!', 'torso', true, false, wolf);
            if (ok && !f.dead && wolf) {
              f.pluginData._silverParalyze = 3.2;
              f.pluginData._silverBurnTimer = 5.0;
              f.pluginData._msMaulTimer = 0; f.pluginData._msMaulTarget = null;
              f.wolfMaulTimer = 0; f.wolfMaulTarget = null;
              const limbs = ['lArm', 'rArm', 'lLeg', 'rLeg'].filter(pk => !f.parts[pk].broken);
              if (limbs.length && Math.random() < 0.40) {
                const pk = limbs[Math.floor(Math.random() * limbs.length)];
                f.parts[pk].hp = 0; f.parts[pk].broken = true;
                f.hp = Math.max(0, Math.round(f.totalHp()));
              }
              spawnRing(f.chest.x, f.chest.y, '#f8fafc', 105, 7);
              spawnPopup(f.head.x, f.head.y - 34, 'TÊ LIỆT ĐẠN BẠC (3.2s)!', '#f8fafc', 16);
              playSFX('shatter');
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
          if (!hit) spawnSparks(s.x, s.y, -Math.sign(s.vx), -0.5, '#f8fafc', 6, 7);
          silverShots.splice(i, 1);
        }
      }
    },
    onDrawWorld(ctx) {
      for (const s of silverShots) {
        ctx.save();
        if (s.trail.length > 1) {
          ctx.strokeStyle = 'rgba(248,250,252,.85)';
          ctx.lineWidth = 5;
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.moveTo(s.trail[0].x, s.trail[0].y);
          for (const pt of s.trail) ctx.lineTo(pt.x, pt.y);
          ctx.stroke();
        }
        setGlow(ctx, '#ffffff', 16);
        ctx.translate(s.x, s.y);
        ctx.rotate(Math.atan2(s.vy, s.vx));
        ctx.fillStyle = '#f8fafc';
        ctx.beginPath();
        ctx.moveTo(12, 0); ctx.lineTo(-6, -4.5); ctx.lineTo(-8, 0); ctx.lineTo(-6, 4.5);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      }
    },
    getHUDTags(f) { return f.skills.has('silverBullet') ? ' 🥈' : ''; },
  });
})();