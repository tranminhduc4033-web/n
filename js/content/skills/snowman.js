'use strict';

(() => {
  const snowmen = [];
  const snowballs = [];
  let seq = 1;

  // Module hiệu ứng cộng dồn 1–4 quả cầu tuyết trên nạn nhân (dính quả 5 -> Đóng băng!)
  Registry.registerModule({
    id: 'snowStackModule',
    onCalcStat(f, key, val) {
      const st = (f && f.pluginData && f.pluginData._snowStacks) || 0;
      if (st > 0 && key === 'speed') {
        return Math.max(0.18, val * Math.max(0.25, 1 - st * 0.15)); // -15%, -30%, -45%, -60%
      }
      return val;
    },
    onUpdatePassive(f, all, dt) {
      const d = f.pluginData;
      if ((d._snowStacks || 0) <= 0) return;
      d._snowDecay = (d._snowDecay || 0) - dt;
      // Lửa làm tan sạch tuyết tích
      if (f.burnTimer > 0) {
        d._snowStacks = 0;
        spawnParts(f.chest.x, f.chest.y, '#bae6fd', 6, 3, 14, 2.6);
        spawnPopup(f.head.x, f.head.y - 24, 'TAN TUYẾT!', '#fb923c', 11);
      } else if (d._snowDecay <= 0) {
        d._snowStacks = Math.max(0, d._snowStacks - 1);
        d._snowDecay = 4.0;
      }
    },
    onDrawFighter(ctx, f) {
      if (f.dead || f.voidDead || !f.pluginData || !f.pluginData._snowStacks) return;
      const st = f.pluginData._snowStacks;
      ctx.save();
      ctx.font = '800 11px system-ui'; ctx.textAlign = 'center';
      ctx.fillStyle = '#bae6fd'; ctx.strokeStyle = 'rgba(0,0,0,.7)'; ctx.lineWidth = 3;
      ctx.strokeText(`❄️${st}/5`, f.head.x, f.head.y - f.head.r - 12);
      ctx.fillText(`❄️${st}/5`, f.head.x, f.head.y - f.head.r - 12);
      ctx.restore();
    },
  });

  Registry.registerSkill({
    id: 'snowman',
    name: 'Người Tuyết',
    cat: 'basic',
    group: 'summon',
    mp: 0,
    cd: 999,
    passive: true,
    getPowerScore(cfg) { return cfg.skills.includes('snowman') ? 1100 : 0; },
    onStartMatch() { snowmen.length = 0; snowballs.length = 0; seq = 1; },
    getActivePets() { return snowmen; },
    onInitFighter(f) { f.pluginData._smSpawned = false; },
    onUpdatePassive(f) {
      if (!f.skills.has('snowman') || f.dead || f.pluginData._smSpawned || koTimer > 0 || winnerText !== '') return;
      f.pluginData._smSpawned = true;
      const hp = Math.max(180, Math.round(f.totalMaxHp() * 0.55));
      const x = clamp(f.hip.x + f.facing * 68, WALL_L + 50, WALL_R - 50);
      snowmen.push({
        id: seq++, owner: f, name: 'Người Tuyết', icon: '⛄',
        barColor: '#7dd3fc', barStroke: '#e0f2fe',
        maxHp: hp, hp, displayHp: hp,
        x, y: isGravityRoom ? f.hip.y : FLOOR - 30,
        headX: x, headY: (isGravityRoom ? f.hip.y : FLOOR - 30) - 42,
        facing: f.facing, scale: 1.0, dead: false, hurtFlash: 0, throwCd: 0.9, bob: rand(0, 6),
        takeDamage(raw, atk, ix, iy) {
          if (this.dead || Registry.isFriendly(this.owner, atk)) return;
          const mult = (atk && (atk.burnTimer > 0 || atk.weaponId === 'flamethrower')) ? 1.8 : 1.0;
          this.hp = Math.max(0, this.hp - Math.max(1, raw * mult));
          this.hurtFlash = 1;
          spawnParts(ix || this.x, iy || this.y, '#e0f2fe', 5, 4, 14, 2.8);
          if (this.hp <= 0) {
            this.dead = true;
            spawnParts(this.x, this.y, '#f8fafc', 18, 8, 22, 4);
            spawnPopup(this.x, this.y - 40, '⛄ TAN CHẢY!', '#bae6fd', 14);
          }
        },
      });
      spawnRing(x, isGravityRoom ? f.hip.y : FLOOR - 20, '#bae6fd', 80, 6);
      spawnPopup(f.head.x, f.head.y - 30, '⛄ TRIỆU HỒI NGƯỜI TUYẾT!', '#e0f2fe', 15);
    },
    onUpdateWorld(dt, grav) {
      // 1. Cập nhật Người Tuyết
      for (let i = snowmen.length - 1; i >= 0; i--) {
        const sm = snowmen[i];
        sm.bob += dt * 4;
        sm.hurtFlash = Math.max(0, sm.hurtFlash - dt * 4);
        sm.displayHp += (sm.hp - sm.displayHp) * 0.14;
        if (sm.dead || !sm.owner || sm.owner.dead) {
          const needWin = !sm.dead;
          sm.dead = true;
          snowmen.splice(i, 1);
          if (needWin) checkWinner();
          continue;
        }
        if (koTimer > 0 || winnerText !== '') continue;
        if (!isGravityRoom) sm.y = hasSolidFloorAt(sm.x) ? FLOOR - 30 : sm.y + 8;
        if (isVoidMap && sm.y > H + 60) { sm.dead = true; snowmen.splice(i, 1); continue; }

        const opp = fighters.filter(f => f !== sm.owner && !f.dead && !Registry.isFriendly(sm.owner, f))
          .sort((a, b) => dist(sm.x, sm.y, a.hip.x, a.hip.y) - dist(sm.x, sm.y, b.hip.x, b.hip.y))[0];
        if (opp) {
          const dx = opp.hip.x - sm.x;
          sm.facing = dx >= 0 ? 1 : -1;
          // Giữ cự ly ném cầu tuyết an toàn
          if (Math.abs(dx) > 360) sm.x = clamp(sm.x + sm.facing * 1.6, WALL_L + 40, WALL_R - 40);
          else if (Math.abs(dx) < 120) sm.x = clamp(sm.x - sm.facing * 1.1, WALL_L + 40, WALL_R - 40);

          sm.throwCd -= dt;
          if (sm.throwCd <= 0 && Math.abs(dx) < 580) {
            sm.throwCd = 1.55;
            const sy = sm.y - 26;
            const a = Math.atan2((opp.chest.y - sy) - 36, opp.chest.x - sm.x);
            snowballs.push({
              owner: sm.owner, x: sm.x + sm.facing * 18, y: sy,
              vx: Math.cos(a) * 15, vy: Math.sin(a) * 15 - 2.2,
              life: 2.6, dmg: Math.max(5, sm.owner.stat('damage') * 0.45),
            });
            playSFX('spit');
          }
        }
        sm.headX = sm.x; sm.headY = sm.y - 42;
      }

      // 2. Cập nhật Quả Cầu Tuyết
      for (let i = snowballs.length - 1; i >= 0; i--) {
        const b = snowballs[i];
        b.life -= dt;
        b.vy += (isGravityRoom ? 0.04 : grav * 0.34);
        b.x += b.vx; b.y += b.vy;
        let hit = false;
        for (const f of fighters) {
          if (f === b.owner || f.dead || Registry.isFriendly(b.owner, f)) continue;
          if (dist(b.x, b.y, f.chest.x, f.chest.y) < 26 * f.scale || dist(b.x, b.y, f.head.x, f.head.y) < f.head.r + 10) {
            hit = true;
            if (!isGodLike(f)) {
              f.burnTimer = Math.max(0, f.burnTimer - 1.2);
              const d = f.pluginData;
              d._snowStacks = (d._snowStacks || 0) + 1;
              d._snowDecay = 6.0;
              if (d._snowStacks >= 5) {
                d._snowStacks = 0;
                f.freezeTimer = Math.max(f.freezeTimer, 2.6);
                spawnRing(f.chest.x, f.chest.y, '#7dd3fc', 95, 7);
                spawnPopup(f.head.x, f.head.y - 30, '❄️ ĐÓNG BĂNG (5/5)!', '#bae6fd', 15);
                playSFX('dragonIce');
              } else {
                const pct = d._snowStacks * 15;
                spawnPopup(f.head.x, f.head.y - 24, `❄️ -${pct}% TỐC (${d._snowStacks}/5)`, '#e0f2fe', 12);
              }
            }
            dealDamage(b.owner, f, b.dmg, b.x, b.y, Math.sign(b.vx) * 4, -1.5, false, 'hit', null, 'torso', false, false, false, false, true);
            spawnParts(b.x, b.y, '#f8fafc', 7, 4, 14, 3);
            break;
          }
        }
        if (hit || b.life <= 0 || b.x < WALL_L - 30 || b.x > WALL_R + 30 || (!isGravityRoom && b.y > getSurf(b.x, b.y) - 4)) {
          if (!hit) spawnParts(b.x, b.y, '#e0f2fe', 5, 3, 12, 2.5);
          snowballs.splice(i, 1);
        }
      }
    },
    onDrawWorld(ctx) {
      for (const sm of snowmen) {
        ctx.save();
        ctx.translate(sm.x, sm.y);
        if (sm.facing === -1) ctx.scale(-1, 1);
        const scarf = (sm.owner && sm.owner.color) ? sm.owner.color : '#38bdf8';
        const col = sm.hurtFlash > 0.25 ? '#bae6fd' : '#f8fafc';
        const by = Math.sin(sm.bob) * 1.5;

        // 2 tay cành cây
        ctx.strokeStyle = '#78350f'; ctx.lineWidth = 3; ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(-14, -16 + by); ctx.lineTo(-28, -26 + by);
        ctx.moveTo(14, -16 + by); ctx.lineTo(28, -24 + by);
        ctx.stroke();

        // 3 quả cầu tuyết
        ctx.fillStyle = col; ctx.strokeStyle = '#94a3b8'; ctx.lineWidth = 1.6;
        ctx.beginPath(); ctx.arc(0, 8, 22, 0, 6.283); ctx.fill(); ctx.stroke();
        ctx.beginPath(); ctx.arc(0, -16 + by, 16, 0, 6.283); ctx.fill(); ctx.stroke();
        ctx.beginPath(); ctx.arc(0, -37 + by, 12, 0, 6.283); ctx.fill(); ctx.stroke();

        // Khăn quàng theo màu phe
        ctx.fillStyle = scarf;
        ctx.beginPath(); ctx.roundRect(-12, -28 + by, 24, 6, 3); ctx.fill();
        ctx.fillRect(6, -24 + by, 5, 13);

        // Nút than, mắt đen, mũi cà rốt
        ctx.fillStyle = '#0f172a';
        for (const cy of [-18, -11, -4]) { ctx.beginPath(); ctx.arc(3, cy + by, 2, 0, 6.283); ctx.fill(); }
        ctx.beginPath(); ctx.arc(4, -40 + by, 1.8, 0, 6.283); ctx.fill();
        ctx.fillStyle = '#f97316';
        ctx.beginPath(); ctx.moveTo(7, -37 + by); ctx.lineTo(18, -35 + by); ctx.lineTo(7, -33 + by); ctx.closePath(); ctx.fill();

        // Mũ chóp đen
        ctx.fillStyle = '#1e293b';
        ctx.fillRect(-13, -49 + by, 26, 3.5);
        ctx.fillRect(-8.5, -62 + by, 17, 14);
        ctx.fillStyle = scarf;
        ctx.fillRect(-8.5, -52 + by, 17, 3);
        ctx.restore();
      }
      for (const b of snowballs) {
        ctx.save();
        ctx.fillStyle = '#f8fafc'; ctx.strokeStyle = '#7dd3fc'; ctx.lineWidth = 1.6;
        ctx.beginPath(); ctx.arc(b.x, b.y, 7.5, 0, 6.283); ctx.fill(); ctx.stroke();
        ctx.restore();
      }
    },
  });
})();