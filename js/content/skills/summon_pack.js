'use strict';

(() => {
  const drones = [];
  const swarms = [];
  const wolves = [];
  let petSeq = 1;

  function isWolf(f) {
    return !!(f && (f.werewolfActive || (f.pluginData && f.pluginData._msTransformed)));
  }

  function hasSilver(f) {
    return f && f.armor && PART_KEYS.some(pk => f.armor[pk].id === 'silverArmor' && f.armor[pk].dur > 0 && f.armor[pk].assembled);
  }

  // 1. Drone Chiến Đấu (Bắn tỉa địch bay/tàng hình · Sợ EMP/Sét)
  Registry.registerSkill({
    id: 'combatDrone',
    name: 'Triệu hồi Drone',
    cat: 'advanced',
    group: 'summon',
    mp: 28,
    cd: 16.0,
    getPowerScore(cfg) { return cfg.skills.includes('combatDrone') ? 650 : 0; },
    onStartMatch() { drones.length = 0; swarms.length = 0; wolves.length = 0; petSeq = 1; },
    getActivePets() { return [...drones, ...wolves]; },
    onUpdatePassive(f) {
      if (!f.skills.has('combatDrone') || f.dead || koTimer > 0 || winnerText !== '') return;
      if (drones.some(d => d.owner === f && !d.dead)) return;
      if (f.isSkillReady('combatDrone') && Math.random() < 0.03) {
        f.useSkillCost('combatDrone');
        const hp = Math.max(90, Math.round(f.totalMaxHp() * 0.35));
        drones.push({
          id: petSeq++, isDrone: true, owner: f, name: 'Drone', icon: '🤖',
          barColor: '#38bdf8', barStroke: '#bae6fd',
          maxHp: hp, hp, displayHp: hp,
          x: f.chest.x, y: f.chest.y - 60, headX: f.chest.x, headY: f.chest.y - 60,
          facing: f.facing, scale: 0.9, dead: false, hurtFlash: 0, shotCd: 0.4, life: 16.0,
          takeDamage(raw, atk, ix, iy) {
            if (this.dead || atk === this.owner || Registry.isFriendly(this.owner, atk)) return;
            this.hp = Math.max(0, this.hp - Math.max(1, raw));
            this.hurtFlash = 1;
            spawnSparks(this.x, this.y, 0, -1, '#38bdf8', 5, 6);
            if (this.hp <= 0) {
              this.dead = true;
              explodeAt(this.x, this.y, atk || null, 75, 16, 8, '#38bdf8', false);
            }
          },
        });
        playSFX('repulsor');
        spawnPopup(f.head.x, f.head.y - 28, '🤖 PHÓNG DRONE!', '#38bdf8', 14);
      }
    },
    onUpdateWorld(dt) {
      for (let i = drones.length - 1; i >= 0; i--) {
        const d = drones[i];
        d.life -= dt;
        d.hurtFlash = Math.max(0, d.hurtFlash - dt * 4);
        d.displayHp += (d.hp - d.displayHp) * 0.14;
        if (d.dead || d.life <= 0 || !d.owner || d.owner.dead) {
          const needWin = !d.dead;
          d.dead = true;
          drones.splice(i, 1);
          if (needWin) checkWinner();
          continue;
        }
        if (koTimer > 0 || winnerText !== '') continue;

        // Sợ Sét: nếu có tia sét rơi trúng gần Drone -> nổ luôn
        if (lightnings.some(l => l.owner !== d.owner && !Registry.isFriendly(d.owner, l.owner) && Math.abs(l.x - d.x) < 42)) {
          d.takeDamage(99999, null, d.x, d.y);
          drones.splice(i, 1); continue;
        }
        const gx = d.owner.chest.x - d.owner.facing * 48;
        const gy = clamp(d.owner.chest.y - 78 + Math.sin(simTime * 4) * 10, CEIL + 30, FLOOR - 90);
        d.x += (gx - d.x) * 0.12; d.y += (gy - d.y) * 0.12;
        d.headX = d.x; d.headY = d.y;

        d.shotCd -= dt;
        if (d.shotCd <= 0) {
          const ens = fighters.filter(f => f !== d.owner && !f.dead && !Registry.isFriendly(d.owner, f));
          if (ens.length) {
            ens.sort((a, b) => ((b.isInvisible() ? 200 : 0) + (b.isJetpackFlying || b.isHovering ? 120 : 0)) - ((a.isInvisible() ? 200 : 0) + (a.isJetpackFlying || a.isHovering ? 120 : 0)));
            const tgt = ens[0];
            d.facing = tgt.chest.x >= d.x ? 1 : -1;
            d.shotCd = 0.68;
            const a = Math.atan2(tgt.chest.y - d.y, tgt.chest.x - d.x);
            projectiles.push({ kind: 'repulsor', x: d.x, y: d.y, vx: Math.cos(a) * 21, vy: Math.sin(a) * 21, owner: d.owner, life: 1.4, color: '#38bdf8', r: 4.5, dmg: Math.max(6, d.owner.stat('damage') * 0.45) });
            playSFX('repulsor');
          }
        }
      }
    },
    onDrawWorld(ctx) {
      for (const d of drones) {
        ctx.save(); ctx.translate(d.x, d.y);
        ctx.fillStyle = d.hurtFlash > 0.2 ? '#fff' : '#1e293b';
        ctx.strokeStyle = '#38bdf8'; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.ellipse(0, 0, 16, 7, 0, 0, 6.283); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#38bdf8'; ctx.beginPath(); ctx.arc(d.facing * 6, 0, 3.2, 0, 6.283); ctx.fill();
        ctx.strokeStyle = '#cbd5e1'; ctx.lineWidth = 1.6;
        const rot = Math.sin(simTime * 40) * 10;
        ctx.beginPath(); ctx.moveTo(-14 - rot, -9); ctx.lineTo(-14 + rot, -9); ctx.moveTo(14 - rot, -9); ctx.lineTo(14 + rot, -9); ctx.stroke();
        ctx.restore();
      }
    },
  });

  // 2. Bầy Ong (Đốt liên tục giảm Chính Xác · Cháy khi gặp Lửa · Tan khi gặp Lốc Gió)
  Registry.registerSkill({
    id: 'beeSwarm',
    name: 'Triệu hồi Bầy Ong',
    cat: 'basic',
    group: 'summon',
    mp: 20,
    cd: 13.0,
    getPowerScore(cfg) { return cfg.skills.includes('beeSwarm') ? 420 : 0; },
    onUpdatePassive(f, all) {
      if (!f.skills.has('beeSwarm') || f.dead || koTimer > 0 || winnerText !== '') return;
      if (f.isSkillReady('beeSwarm') && Math.random() < 0.025) {
        const opp = f.pickTarget(all);
        if (!opp || opp.dead) return;
        f.useSkillCost('beeSwarm');
        swarms.push({ x: f.chest.x, y: f.chest.y - 20, owner: f, life: 8.0, tick: 0.4 });
        spawnPopup(f.head.x, f.head.y - 28, '🐝 BẦY ONG!', '#facc15', 15);
      }
    },
    onUpdateWorld(dt) {
      for (let i = swarms.length - 1; i >= 0; i--) {
        const sw = swarms[i];
        sw.life -= dt; sw.tick -= dt;
        if (sw.life <= 0 || !sw.owner || sw.owner.dead || koTimer > 0 || winnerText !== '') { swarms.splice(i, 1); continue; }
        if (tornadoes.some(t => Math.abs(t.x - sw.x) < 110) || projectiles.some(p => ['flame', 'fireball', 'meteor'].includes(p.kind) && dist(p.x, p.y, sw.x, sw.y) < 55)) {
          spawnParts(sw.x, sw.y, '#fb923c', 12, 6, 16, 3);
          spawnPopup(sw.x, sw.y - 20, 'TAN BẦY ONG!', '#fb923c', 12);
          swarms.splice(i, 1); continue;
        }
        const opp = fighters.filter(f => f !== sw.owner && !f.dead && !Registry.isFriendly(sw.owner, f))
          .sort((a, b) => dist(sw.x, sw.y, a.chest.x, a.chest.y) - dist(sw.x, sw.y, b.chest.x, b.chest.y))[0];
        if (opp) {
          sw.x += clamp((opp.chest.x - sw.x) * 0.08, -7, 7);
          sw.y += clamp((opp.chest.y - sw.y) * 0.08, -7, 7);
          if (sw.tick <= 0 && dist(sw.x, sw.y, opp.chest.x, opp.chest.y) < 52) {
            sw.tick = 0.45;
            if (dealDamage(sw.owner, opp, Math.max(4, sw.owner.stat('damage') * 0.28), opp.head.x, opp.head.y, 0, -1, false, 'hit', 'ONG ĐỐT!', 'head', false, false, false, false, false, true) && !opp.dead) { if (!isGodLike(opp)) opp.spitBlindTimer = Math.max(opp.spitBlindTimer, 1.5); }
          }
        }
      }
    },
    onDrawWorld(ctx) {
      for (const sw of swarms) {
        ctx.save();
        for (let k = 0; k < 9; k++) {
          const a = simTime * 13 + k * 0.75;
          const bx = sw.x + Math.cos(a) * (12 + (k % 3) * 6);
          const by = sw.y + Math.sin(a * 1.6) * (10 + (k % 2) * 5);
          // Cánh trắng rung
          ctx.fillStyle = 'rgba(248,250,252,.78)';
          const wingY = by - 2.5 + Math.sin(simTime * 55 + k) * 1.5;
          ctx.beginPath(); ctx.ellipse(bx - 2, wingY, 2.5, 1.5, -0.4, 0, 6.283); ctx.fill();
          ctx.beginPath(); ctx.ellipse(bx + 2, wingY, 2.5, 1.5, 0.4, 0, 6.283); ctx.fill();
          // Thân ong vàng sọc đen
          ctx.fillStyle = '#facc15';
          ctx.beginPath(); ctx.ellipse(bx, by, 3.6, 2.4, 0, 0, 6.283); ctx.fill();
          ctx.fillStyle = '#0f172a';
          ctx.fillRect(bx - 0.8, by - 2.2, 1.6, 4.4);
        }
        ctx.restore();
      }
    },
  });

  // 3. Bầy Sói Con (2 con sói săn nhỏ · Cắn chảy máu cộng hưởng Ma Sói/Người Sói)
  Registry.registerSkill({
    id: 'wolfPack',
    name: 'Triệu hồi Bầy Sói',
    cat: 'advanced',
    group: 'summon',
    mp: 32,
    cd: 18.0,
    getPowerScore(cfg) { return cfg.skills.includes('wolfPack') ? 950 : 0; },
    onUpdatePassive(f) {
      if (!f.skills.has('wolfPack') || f.dead || koTimer > 0 || winnerText !== '') return;
      if (wolves.some(w => w.owner === f && !w.dead)) return;
      if (f.isSkillReady('wolfPack') && Math.random() < 0.03) {
        f.useSkillCost('wolfPack');
        const hp = Math.max(120, Math.round(f.totalMaxHp() * 0.45));
        for (let k = 0; k < 2; k++) {
          wolves.push({
            id: petSeq++, owner: f, name: `Sói Săn ${k + 1}`, icon: '🐕',
            barColor: '#94a3b8', barStroke: '#e2e8f0',
            maxHp: hp, hp, displayHp: hp,
            x: clamp(f.hip.x + (k === 0 ? -45 : 45), WALL_L + 40, WALL_R - 40),
            y: isGravityRoom ? f.hip.y : FLOOR - 22,
            vx: 0, vy: 0,
            headX: f.hip.x, headY: f.hip.y - 16,
            facing: f.facing, scale: 0.95, dead: false, hurtFlash: 0, atkCd: 0.45 + k * 0.3, phase: rand(0, 6), life: 18.0,
            takeDamage(raw, atk) {
              if (this.dead || atk === this.owner || Registry.isFriendly(this.owner, atk)) return;
              this.hp = Math.max(0, this.hp - Math.max(1, raw));
              this.hurtFlash = 1;
              if (this.hp <= 0) {
                this.dead = true;
                spawnParts(this.x, this.y, '#94a3b8', 12, 6, 16, 3);
              }
            },
          });
        }
        playSFX('howl');
        spawnPopup(f.head.x, f.head.y - 30, '🐺 TRIỆU HỒI BẦY SÓI!', '#e2e8f0', 15);
      }
    },
    onUpdateWorld(dt, grav) {
      for (let i = wolves.length - 1; i >= 0; i--) {
        const w = wolves[i];
        w.life -= dt; w.atkCd = Math.max(0, w.atkCd - dt);
        w.hurtFlash = Math.max(0, w.hurtFlash - dt * 4);
        w.displayHp += (w.hp - w.displayHp) * 0.14;
        if (w.dead || w.life <= 0 || !w.owner || w.owner.dead) {
          const needWin = !w.dead;
          w.dead = true;
          wolves.splice(i, 1);
          if (needWin) checkWinner();
          continue;
        }
        if (koTimer > 0 || winnerText !== '') continue;

        if (!isGravityRoom) {
          const sy = hasSolidFloorAt(w.x) ? FLOOR - 22 : H + 120;
          w.vy += grav * 0.85;
          w.x += w.vx;
          w.y += w.vy;
          w.vx *= 0.90;
          if (w.y >= sy && sy <= H) { w.y = sy; w.vy = 0; }
        }
        w.x = clamp(w.x, WALL_L + 28, WALL_R - 28);
        if (isVoidMap && w.y > H + 50) { w.dead = true; wolves.splice(i, 1); continue; }

        const packBonus = isWolf(w.owner) ? 1.35 : 1.0;
        const opp = fighters.filter(f => f !== w.owner && !f.dead && !Registry.isFriendly(w.owner, f))
          .sort((a, b) => dist(w.x, w.y, a.hip.x, a.hip.y) - dist(w.x, w.y, b.hip.x, b.hip.y))[0];
        if (opp) {
          const dx = opp.hip.x - w.x;
          const dy = opp.hip.y - w.y;
          const d2d = Math.hypot(dx, dy);
          w.facing = dx >= 0 ? 1 : -1;
          const grounded = isGravityRoom || Math.abs(w.y - (FLOOR - 22)) < 6;

          if (Math.abs(dx) > 38) {
            w.x = clamp(w.x + w.facing * 5.6 * packBonus, WALL_L + 28, WALL_R - 28);
            w.phase += dt * 16;
          }
          // Nhảy vồ nếu địch đang bay/đứng trên bục cao
          if (grounded && dy < -52 && Math.abs(dx) < 220 && !isGravityRoom) {
            w.vy = clamp(dy * 0.08 - 9, -15, -8.5);
            w.vx = w.facing * 6;
          }
          // Chỉ cắn khi chạm đúng tầm 2D (tránh cắn gió dưới sàn)
          if (d2d < 58 * opp.scale && w.atkCd <= 0) {
            w.atkCd = 0.88;
            const dmg = Math.max(8, w.owner.stat('damage') * 0.55 * packBonus);
            if (dealDamage(w.owner, opp, dmg, opp.hip.x, opp.hip.y, w.facing * 5, 2, false, 'slashCrit', 'SÓI CẮN!', 'lLeg', true)) {
              if (!opp.dead && !isGodLike(opp)) { opp.bleedTimer = Math.max(opp.bleedTimer, 3.5); opp.bleedOwner = w.owner; }
              if (hasSilver(opp)) {
                w.takeDamage(w.maxHp * 0.35, opp);
                spawnPopup(w.x, w.y - 24, 'BỎNG BẠC!', '#f8fafc', 11);
              }
            }
          }
        }
        w.headX = w.x + w.facing * 24; w.headY = w.y - 12;
      }
    },
    onDrawWorld(ctx) {
      for (const w of wolves) {
        ctx.save(); ctx.translate(w.x, w.y);
        if (w.facing === -1) ctx.scale(-1, 1);
        const col = w.hurtFlash > 0.2 ? '#fff' : (isWolf(w.owner) ? '#334155' : '#64748b');
        const st = Math.sin(w.phase) * 6;
        ctx.strokeStyle = col; ctx.lineWidth = 4; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(-14, -4); ctx.lineTo(-24, -10); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(-10, 4); ctx.lineTo(-12 - st, 18); ctx.moveTo(10, 4); ctx.lineTo(12 + st, 18); ctx.stroke();
        ctx.fillStyle = col; ctx.beginPath(); ctx.ellipse(0, 0, 18, 9, 0, 0, 6.283); ctx.fill();
        ctx.beginPath(); ctx.moveTo(12, -4); ctx.lineTo(20, -14); ctx.lineTo(30, -8); ctx.lineTo(28, -2); ctx.lineTo(16, 2); ctx.closePath(); ctx.fill();
        ctx.fillStyle = '#ef4444'; ctx.beginPath(); ctx.arc(21, -8, 1.8, 0, 6.283); ctx.fill();
        ctx.restore();
      }
    },
  });
})();
