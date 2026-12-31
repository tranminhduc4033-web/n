'use strict';

// ================================================================
// SKILL / PET: RAPTOR (To, nhanh, đau, 1.25x HP chủ, Nhảy + Cắn xé mọi phe)
// ================================================================
(() => {
  const raptors = [];
  let nextId = 1;

  function getEnemyTargets(self) {
    const out = [];
    for (const f of fighters) {
      if (f !== self.owner && !f.dead && !Registry.isFriendly(self.owner, f)) {
        out.push({ kind: 'fighter', ref: f, x: f.hip.x, y: f.hip.y, cx: f.chest.x, cy: f.chest.y, scale: f.scale });
      }
    }
    for (const d of dragons) {
      if (!d.dead && d.owner !== self.owner && !Registry.isFriendly(self.owner, d.owner)) {
        out.push({ kind: 'dragon', ref: d, x: d.x, y: d.y, cx: d.x, cy: d.y - 14, scale: 1.8 });
      }
    }
    for (const p of Registry.getActivePets()) {
      if (p !== self && !p.dead && p.owner !== self.owner && !Registry.isFriendly(self.owner, p.owner)) {
        out.push({ kind: 'pet', ref: p, x: p.x, y: p.y, cx: p.x, cy: p.y - 14, scale: p.scale || 1.5 });
      }
    }
    out.sort((a, b) => dist(self.x, self.y, a.x, a.y) - dist(self.x, self.y, b.x, b.y));
    return out;
  }

  function hitTarget(self, t, dmg, kbx, kby, label, heavy = false) {
    if (t.kind === 'fighter') {
      if (dealDamage(self.owner, t.ref, dmg, t.cx, t.cy, kbx, kby, heavy, 'slashCrit', label, 'torso', true) && !t.ref.dead && !isGodLike(t.ref)) {
        t.ref.bleedTimer = Math.max(t.ref.bleedTimer, 4.0);
        t.ref.bleedOwner = self.owner;
      }
    } else if (typeof t.ref.takeDamage === 'function') {
      t.ref.takeDamage(dmg, self.owner, t.cx, t.cy, true);
    }
  }

  function makeRaptor(owner) {
    const maxHp = Math.max(360, Math.round(owner.totalMaxHp() * 1.25));
    const x = clamp(owner.hip.x + (owner.facing || 1) * 90, WALL_L + 75, WALL_R - 75);
    const y = isGravityRoom ? H * 0.48 : FLOOR - 48;
    return {
      id: nextId++,
      owner,
      name: 'Raptor',
      icon: '🦖',
      barColor: '#22c55e',
      barStroke: '#86efac',
      maxHp,
      hp: maxHp,
      displayHp: maxHp,
      x,
      y,
      vx: 0,
      vy: 0,
      headX: x + (owner.facing || 1) * 56,
      headY: y - 36,
      facing: owner.facing || 1,
      scale: 1.75,
      dead: false,
      atkCd: 0.7,
      maulTarget: null,
      maulTimer: 0,
      maulTick: 0,
      walkPhase: 0,
      hurtFlash: 0,
      takeDamage(rawDmg, atk, ix, iy) {
        if (this.dead || atk === this.owner || Registry.isFriendly(this.owner, atk)) return;
        const dmg = Math.max(1, Number(rawDmg) || 0);
        this.hp = Math.max(0, this.hp - dmg);
        this.hurtFlash = 1;
        if (atk && atk.matchStats) atk.matchStats.dmgDealt += dmg;
        spawnDmg(ix || this.x, iy || this.y - 34, dmg, '#86efac', dmg > 22);
        spawnSparks(ix || this.x, iy || this.y, 0, -1, '#4ade80', 6, 6);
        if (this.hp <= 0) {
          this.dead = true;
          this.maulTarget = null;
          spawnRing(this.x, this.y, '#22c55e', 150, 9);
          spawnParts(this.x, this.y, '#15803d', 28, 12, 26, 5);
          playSFX('explode');
          spawnPopup(this.x, this.y - 48, 'RAPTOR BỊ HẠ!', '#86efac', 16);
          const idx = raptors.indexOf(this);
          if (idx >= 0) raptors.splice(idx, 1);
          checkWinner();
        }
      },
    };
  }

  Registry.registerSkill({
    id: 'raptor',
    name: 'Triệu hồi Raptor',
    cat: 'evolution',
    mp: 0,
    cd: 999,
    passive: true,
    petExcl: true,
    getPowerScore(cfg) {
      return cfg.skills.includes('raptor') ? 54 : 0;
    },
    onStartMatch() {
      raptors.length = 0;
      nextId = 1;
      for (const f of fighters) {
        if (f.skills.has('raptor') && !f.dead) raptors.push(makeRaptor(f));
      }
    },
    getActivePets() {
      return raptors;
    },
    onUpdateWorld(dt, grav) {
      for (let i = raptors.length - 1; i >= 0; i--) {
        const r = raptors[i];
        if (r.dead) { raptors.splice(i, 1); continue; }
        r.displayHp += (r.hp - r.displayHp) * 0.14;
        r.hurtFlash = Math.max(0, r.hurtFlash - dt * 4);
        r.atkCd = Math.max(0, r.atkCd - dt);

        if (isVoidMap && !isGravityRoom) {
          if (r.x < WALL_L + 95) r.facing = 1;
          else if (r.x > WALL_R - 95) r.facing = -1;
          if (!hasSolidFloorAt(r.x + r.facing * 55)) r.facing = r.x < W / 2 ? 1 : -1;
        }
        if (isVoidMap && r.y > H + 85) {
          r.dead = true;
          raptors.splice(i, 1);
          spawnPopup(clamp(r.x, 80, W - 80), H - 48, 'RAPTOR RƠI HƯ VÔ!', '#c084fc', 15);
          checkWinner();
          continue;
        }

        for (let bi = dragonBreaths.length - 1; bi >= 0; bi--) {
          const br = dragonBreaths[bi];
          if (br.owner === r.owner || Registry.isFriendly(r.owner, br.owner) || br.hitSet.has('rp' + r.id)) continue;
          if (dist(br.x, br.y, r.x, r.y) < br.r + 56) {
            br.hitSet.add('rp' + r.id);
            r.takeDamage(7.5, br.owner, br.x, br.y);
            if (r.dead) break;
          }
        }
        if (r.dead) continue;

        const enemies = getEnemyTargets(r);
        const opp = enemies[0];

        if (r.maulTimer > 0) {
          r.maulTimer -= dt;
          r.maulTick -= dt;
          const t = r.maulTarget;
          if (!t || t.ref.dead) {
            r.maulTimer = 0;
            r.maulTarget = null;
          } else {
            const tx = t.kind === 'fighter' ? t.ref.chest.x : t.ref.x;
            const ty = t.kind === 'fighter' ? t.ref.chest.y : t.ref.y;
            r.x = tx - r.facing * 26;
            r.y = ty;
            r.vx = 0;
            r.vy = 0;
            if (t.kind === 'fighter' && !isGodLike(t.ref) && !Registry.isMinorStunImmune(t.ref)) {
              t.ref.stun = Math.max(t.ref.stun, 0.18);
            }
            if (r.maulTick <= 0) {
              r.maulTick = 0.20;
              t.cx = tx; t.cy = ty;
              hitTarget(r, t, Math.max(14, r.owner.stat('damage') * 1.05), rand(-3, 3), -2, 'CẮN XÉ!', false);
            }
          }
        } else {
          if (isGravityRoom) {
            if (opp) {
              r.vx += (opp.x - r.x) * 0.015;
              r.vy += (opp.y - r.y) * 0.015;
            }
            r.vx *= 0.92;
            r.vy *= 0.92;
            r.x += r.vx;
            r.y += r.vy;
          } else {
            const sy = hasSolidFloorAt(r.x) ? FLOOR - 48 : H + 140;
            r.vy += grav * 0.85;
            r.x += r.vx;
            r.y += r.vy;
            r.vx *= 0.86;
            if (r.y >= sy && sy <= H) { r.y = sy; r.vy = 0; }
          }
          r.x = clamp(r.x, WALL_L + 60, WALL_R - 60);

          if (opp) {
            const dx = opp.x - r.x, dy = opp.y - r.y, d = Math.hypot(dx, dy);
            r.facing = dx >= 0 ? 1 : -1;
            const grounded = isGravityRoom || Math.abs(r.y - (FLOOR - 48)) < 8;
            if (Math.abs(dx) > 76) {
              r.x = clamp(r.x + r.facing * 6.8, WALL_L + 60, WALL_R - 60);
              r.walkPhase += dt * 15;
            }
            if (r.atkCd <= 0) {
              if (d < 115) {
                r.atkCd = 1.55;
                if (Math.random() < 0.55) {
                  r.maulTarget = opp;
                  r.maulTimer = 0.85;
                  r.maulTick = 0.05;
                  playSFX('slashCrit');
                  spawnPopup(opp.x, opp.y - 40, 'RAPTOR VỒ!', '#4ade80', 16);
                } else {
                  hitTarget(r, opp, Math.max(20, r.owner.stat('damage') * 1.55), r.facing * 14, -7, 'CÀO!', true);
                }
              } else if (grounded && d > 130 && d < 360 && !isGravityRoom) {
                r.atkCd = 1.80;
                r.vx = r.facing * 18;
                r.vy = clamp(dy * 0.06 - 12.5, -17, -9.5);
                playSFX('howl');
                spawnPopup(r.x, r.y - 54, 'NHẢY VỒ!', '#86efac', 14);
              }
            }
          }
        }
        r.headX = r.x + r.facing * 56;
        r.headY = r.y - 36 + Math.sin(r.walkPhase) * 2.5;
      }
    },
    onDrawWorld(ctx) {
      for (const r of raptors) {
        ctx.save();
        ctx.translate(r.x, r.y);
        if (r.facing === -1) ctx.scale(-1, 1);
        ctx.scale(1.75, 1.75);

        const col = r.hurtFlash > 0.25 ? '#ffffff' : '#15803d';
        const dark = r.hurtFlash > 0.25 ? '#cbd5e1' : '#064e3b';
        const belly = r.hurtFlash > 0.25 ? '#e2e8f0' : '#bef264';
        const st = Math.sin(r.walkPhase) * 9;
        const wag = Math.sin(simTime * 8 + r.id) * 3;
        const jaw = r.maulTimer > 0 ? (0.34 + Math.sin(simTime * 28) * 0.16) : 0.08;

        const drawRaptorLeg = (hipX, shift, isBack) => {
          const lx = hipX + shift;
          ctx.save();
          ctx.lineCap = 'round';
          ctx.lineJoin = 'round';
          // Đùi cơ bắp
          ctx.fillStyle = isBack ? dark : col;
          ctx.strokeStyle = '#052e16';
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          ctx.ellipse(hipX + shift * 0.3, 6, 7.5, 11, -0.35 + shift * 0.03, 0, 6.283);
          ctx.fill();
          ctx.stroke();
          // Cẳng chân ngược khớp (digitigrade)
          ctx.strokeStyle = isBack ? dark : col;
          ctx.lineWidth = 4.5;
          ctx.beginPath();
          ctx.moveTo(hipX + 3 + shift * 0.4, 13);
          ctx.lineTo(lx - 4, 21);
          ctx.lineTo(lx + 1, 28);
          ctx.stroke();
          // Bàn chân & móng vuốt cong hình lưỡi liềm (sickle claw)
          ctx.strokeStyle = '#052e16';
          ctx.lineWidth = 2.4;
          ctx.beginPath();
          ctx.moveTo(lx + 1, 28); ctx.lineTo(lx + 8, 28.5);
          ctx.stroke();
          ctx.strokeStyle = '#fef9c3';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.moveTo(lx + 2, 26);
          ctx.quadraticCurveTo(lx + 7, 20, lx + 11, 24);
          ctx.stroke();
          ctx.restore();
        };

        // 1. Chân sau & Tay sau
        drawRaptorLeg(-6, -st, true);

        // 2. Đuôi thằn lằn thuôn nhọn giữ thăng bằng
        ctx.fillStyle = col;
        ctx.strokeStyle = '#052e16';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(-14, -8);
        ctx.quadraticCurveTo(-42, -16 + wag, -68, -4 + wag * 1.4);
        ctx.quadraticCurveTo(-42, -4 + wag, -14, 3);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        // Vân sọc trên đuôi
        ctx.strokeStyle = dark;
        ctx.lineWidth = 2;
        for (let tx = -24; tx >= -54; tx -= 10) {
          ctx.beginPath(); ctx.moveTo(tx, -11 + wag * 0.5); ctx.lineTo(tx - 2, -6 + wag * 0.5); ctx.stroke();
        }

        // 3. Thân thuôn + Cổ cong chữ S + Bụng sáng
        ctx.fillStyle = col;
        ctx.strokeStyle = '#052e16';
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.moveTo(-18, -4);
        ctx.quadraticCurveTo(-6, -18, 12, -14);
        ctx.quadraticCurveTo(22, -20, 26, -27);
        ctx.lineTo(32, -21);
        ctx.quadraticCurveTo(26, -8, 18, 2);
        ctx.quadraticCurveTo(0, 11, -18, 2);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // Bụng sáng & sọc vằn lưng
        ctx.fillStyle = belly;
        ctx.beginPath();
        ctx.ellipse(2, 2.5, 14, 4.5, -0.22, 0, 6.283);
        ctx.fill();
        ctx.strokeStyle = dark;
        ctx.lineWidth = 2.2;
        for (let sx = -10; sx <= 10; sx += 7) {
          ctx.beginPath(); ctx.moveTo(sx, -13); ctx.lineTo(sx - 2, -6); ctx.stroke();
        }

        // 4. Chân trước
        drawRaptorLeg(2, st, false);

        // 5. Tay trước có khuỷu & 3 móng vuốt sắc
        ctx.strokeStyle = col;
        ctx.lineWidth = 3.2;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(15, -3); ctx.lineTo(22, 3); ctx.lineTo(28, 1);
        ctx.stroke();
        ctx.strokeStyle = '#f8fafc';
        ctx.lineWidth = 1.4;
        for (let c = -1; c <= 1; c++) {
          ctx.beginPath(); ctx.moveTo(28, 1); ctx.lineTo(32, 2 + c * 2.2); ctx.stroke();
        }

        // 6. Đầu Velociraptor sắc cạnh + Mắt bò sát + Răng tam giác
        ctx.save();
        ctx.translate(27, -23);
        // Hàm dưới (há theo góc jaw)
        ctx.save();
        ctx.translate(2, 4);
        ctx.rotate(jaw);
        ctx.fillStyle = dark;
        ctx.strokeStyle = '#052e16';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(-2, 0); ctx.lineTo(19, 0.5); ctx.lineTo(17, 4); ctx.lineTo(-2, 4);
        ctx.closePath(); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#ffffff';
        for (let tx = 4; tx <= 15; tx += 3.6) {
          ctx.beginPath(); ctx.moveTo(tx, 0); ctx.lineTo(tx + 1.2, -2.5); ctx.lineTo(tx + 2.4, 0); ctx.fill();
        }
        ctx.restore();

        // Hộp sọ & mõm trên thuôn
        ctx.fillStyle = col;
        ctx.strokeStyle = '#052e16';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(-4, -3);
        ctx.lineTo(4, -8);
        ctx.lineTo(22, -4);
        ctx.quadraticCurveTo(25, -1, 23, 3);
        ctx.lineTo(2, 3.5);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // Răng hàm trên tam giác
        ctx.fillStyle = '#ffffff';
        for (let tx = 6; tx <= 20; tx += 3.5) {
          ctx.beginPath(); ctx.moveTo(tx, 3); ctx.lineTo(tx + 1.2, 6); ctx.lineTo(tx + 2.4, 3); ctx.fill();
        }
        // Gờ mày, mắt vàng con ngươi dọc & lỗ mũi
        ctx.strokeStyle = dark; ctx.lineWidth = 1.8;
        ctx.beginPath(); ctx.moveTo(2, -5.5); ctx.lineTo(9, -4.5); ctx.stroke();
        ctx.fillStyle = '#fde047';
        ctx.beginPath(); ctx.ellipse(5.5, -2.8, 2.6, 1.9, -0.15, 0, 6.283); ctx.fill();
        ctx.fillStyle = '#0f172a';
        ctx.fillRect(5.2, -4.4, 0.9, 3.2);
        ctx.beginPath(); ctx.arc(20, -2, 0.9, 0, 6.283); ctx.fill();

        ctx.restore();
        ctx.restore();
      }
    },
  });
})();