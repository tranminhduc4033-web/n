'use strict';

// ================================================================
// SKILL / PET: VOI (To khủng bố, 1.5x HP chủ, Húc + Dậm mạnh, đánh mọi phe)
// ================================================================
(() => {
  const elephants = [];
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

  function hitTarget(self, t, dmg, kbx, kby, label) {
    if (t.kind === 'fighter') {
      dealDamage(self.owner, t.ref, dmg, t.cx, t.cy, kbx, kby, true, 'explode', label, 'torso', true);
    } else if (typeof t.ref.takeDamage === 'function') {
      t.ref.takeDamage(dmg, self.owner, t.cx, t.cy, true);
      if (t.ref.vx !== undefined) { t.ref.vx += kbx * 0.35; t.ref.vy += kby * 0.25; }
    }
  }

  function makeElephant(owner) {
    const maxHp = Math.max(450, Math.round(owner.totalMaxHp() * 1.5));
    const x = clamp(owner.hip.x + (owner.facing || 1) * 115, WALL_L + 110, WALL_R - 110);
    const y = isGravityRoom ? H * 0.48 : FLOOR - 78;
    return {
      id: nextId++,
      owner,
      name: 'Voi Chiến',
      icon: '🐘',
      barColor: '#94a3b8',
      barStroke: '#e2e8f0',
      maxHp,
      hp: maxHp,
      displayHp: maxHp,
      x,
      y,
      vx: 0,
      vy: 0,
      headX: x + (owner.facing || 1) * 76,
      headY: y - 24,
      facing: owner.facing || 1,
      scale: 2.2,
      dead: false,
      atkCd: 1.0,
      chargeTimer: 0,
      stompAnim: 0,
      walkPhase: 0,
      hurtFlash: 0,
      hitSet: new Set(),
      takeDamage(rawDmg, atk, ix, iy) {
        if (this.dead || atk === this.owner || Registry.isFriendly(this.owner, atk)) return;
        const dmg = Math.max(1, Number(rawDmg) || 0);
        this.hp = Math.max(0, this.hp - dmg);
        this.hurtFlash = 1;
        if (atk && atk.matchStats) atk.matchStats.dmgDealt += dmg;
        spawnDmg(ix || this.x, iy || this.y - 42, dmg, '#cbd5e1', dmg > 25);
        spawnSparks(ix || this.x, iy || this.y, 0, -1, '#e2e8f0', 6, 6);
        if (this.hp <= 0) {
          this.dead = true;
          spawnRing(this.x, this.y, '#94a3b8', 210, 11);
          spawnParts(this.x, this.y, '#64748b', 36, 14, 32, 6);
          playSFX('explode');
          spawnPopup(this.x, this.y - 68, 'VOI NGÃ GỤC!', '#cbd5e1', 18);
          const idx = elephants.indexOf(this);
          if (idx >= 0) elephants.splice(idx, 1);
          checkWinner();
        }
      },
    };
  }

  Registry.registerSkill({
    id: 'elephant',
    name: 'Triệu hồi Voi (1.5× HP)',
    cat: 'evolution',
    mp: 0,
    cd: 999,
    passive: true,
    petExcl: true,
    getPowerScore(cfg) {
      return cfg.skills.includes('elephant') ? 56 : 0;
    },
    onStartMatch() {
      elephants.length = 0;
      nextId = 1;
      for (const f of fighters) {
        if (f.skills.has('elephant') && !f.dead) elephants.push(makeElephant(f));
      }
    },
    getActivePets() {
      return elephants;
    },
    onUpdateWorld(dt, grav) {
      for (let i = elephants.length - 1; i >= 0; i--) {
        const e = elephants[i];
        if (e.dead) { elephants.splice(i, 1); continue; }
        e.displayHp += (e.hp - e.displayHp) * 0.12;
        e.hurtFlash = Math.max(0, e.hurtFlash - dt * 4);
        e.stompAnim = Math.max(0, e.stompAnim - dt * 3);
        e.atkCd = Math.max(0, e.atkCd - dt);

        if (isVoidMap && !isGravityRoom) {
          if (e.x < WALL_L + 115) e.facing = 1;
          else if (e.x > WALL_R - 115) e.facing = -1;
          if (!hasSolidFloorAt(e.x + e.facing * 70)) e.facing = e.x < W / 2 ? 1 : -1;
        }
        if (isVoidMap && e.y > H + 85) {
          e.dead = true;
          elephants.splice(i, 1);
          spawnPopup(clamp(e.x, 80, W - 80), H - 48, 'VOI RƠI HƯ VÔ!', '#c084fc', 16);
          checkWinner();
          continue;
        }

        for (let bi = dragonBreaths.length - 1; bi >= 0; bi--) {
          const br = dragonBreaths[bi];
          if (br.owner === e.owner || Registry.isFriendly(e.owner, br.owner) || br.hitSet.has('el' + e.id)) continue;
          if (dist(br.x, br.y, e.x, e.y) < br.r + 76) {
            br.hitSet.add('el' + e.id);
            e.takeDamage(7.5, br.owner, br.x, br.y);
            if (e.dead) break;
          }
        }
        if (e.dead) continue;

        if (isGravityRoom) {
          e.y += (H * 0.48 + Math.sin(simTime * 2 + e.id) * 45 - e.y) * 0.04;
        } else {
          const sy = hasSolidFloorAt(e.x) ? FLOOR - 78 : H + 140;
          e.vy += grav * 0.8;
          e.y += e.vy;
          if (e.y >= sy && sy <= H) { e.y = sy; e.vy = 0; }
        }

        const enemies = getEnemyTargets(e);
        const opp = enemies[0];

        if (e.chargeTimer > 0) {
          e.chargeTimer -= dt;
          e.x = clamp(e.x + e.facing * 13.5, WALL_L + 95, WALL_R - 95);
          e.walkPhase += dt * 16;
          if (Math.random() < 0.65) spawnParts(e.x - e.facing * 55, e.y + 66, '#94a3b8', 2, 3.5, 14, 5);
          for (const t of enemies) {
            const key = t.kind + (t.ref.id || 0);
            if (!e.hitSet.has(key) && dist(e.x + e.facing * 62, e.y, t.cx, t.cy) < 88 * Math.max(1, t.scale * 0.6)) {
              e.hitSet.add(key);
              hitTarget(e, t, Math.max(26, e.owner.stat('damage') * 1.95), e.facing * 28, -13, 'VOI HÚC!');
              shake = Math.max(shake, 16);
            }
          }
        } else if (opp) {
          const dx = opp.x - e.x;
          if (Math.abs(dx) > 20) e.facing = dx >= 0 ? 1 : -1;
          const d = Math.abs(dx);
          if (d > 145) {
            e.x = clamp(e.x + e.facing * 3.1, WALL_L + 95, WALL_R - 95);
            e.walkPhase += dt * 6;
          }
          if (e.atkCd <= 0) {
            if (d < 185 && Math.random() < 0.55) {
              e.atkCd = 2.8;
              e.stompAnim = 1.0;
              shake = Math.max(shake, 20);
              playSFX('explode');
              addDecal(e.x, FLOOR - 1, 'crack', 84);
              damageTilesAt(e.x, FLOOR, 145, 1100);
              spawnRing(e.x, e.y + 70, '#cbd5e1', 240, 11);
              spawnPopup(e.x, e.y - 105, 'DẬM ĐẤT!', '#e2e8f0', 19);
              for (const t of enemies) {
                if (dist(e.x, e.y, t.x, t.y) < 245) {
                  const dir = Math.sign(t.x - e.x) || e.facing;
                  hitTarget(e, t, Math.max(22, e.owner.stat('damage') * 1.75), dir * 18, -15, 'CHẤN ĐỘNG!');
                }
              }
            } else if (d >= 130 && d < 540) {
              e.atkCd = 3.0;
              e.chargeTimer = 0.78;
              e.hitSet.clear();
              playSFX('roar');
              spawnPopup(e.x, e.y - 105, 'VOI HÚC!', '#fde047', 19);
            }
          }
        }
        e.headX = e.x + e.facing * 76;
        e.headY = e.y - 24 + Math.sin(e.walkPhase) * 3;
      }
    },
    onDrawWorld(ctx) {
      for (const e of elephants) {
        ctx.save();
        ctx.translate(e.x, e.y);
        if (e.facing === -1) ctx.scale(-1, 1);
        ctx.scale(1.78, 1.78);

        const flash = e.hurtFlash > 0.25;
        const col = flash ? '#ffffff' : '#64748b';
        const dark = flash ? '#cbd5e1' : '#334155';
        const mid = flash ? '#e2e8f0' : '#475569';
        const saddleCol = (e.owner && e.owner.color) ? e.owner.color : '#b91c1c';
        const stompOff = e.stompAnim > 0.35 ? -13 : 0;
        const step = Math.sin(e.walkPhase) * 7;
        const trunkLift = e.chargeTimer > 0 ? -24 : (e.stompAnim > 0.2 ? -10 : 0);

        const drawLeg = (lx, ly, w, h, fillCol) => {
          ctx.fillStyle = fillCol;
          ctx.strokeStyle = '#0f172a';
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          ctx.moveTo(lx - 2, ly);
          ctx.quadraticCurveTo(lx + w * 0.5, ly - 3, lx + w + 2, ly);
          ctx.lineTo(lx + w, ly + h - 4);
          ctx.quadraticCurveTo(lx + w + 1.5, ly + h, lx + w - 1, ly + h);
          ctx.lineTo(lx + 1, ly + h);
          ctx.quadraticCurveTo(lx - 1.5, ly + h, lx, ly + h - 4);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
          // 3 móng chân voi trắng ngà
          ctx.fillStyle = '#fef3c7';
          for (let n = 0; n < 3; n++) {
            ctx.beginPath();
            ctx.arc(lx + 4 + n * 4.5, ly + h - 1.2, 2.2, Math.PI, 0);
            ctx.fill();
          }
        };

        // Đuôi voi + chùm lông
        ctx.strokeStyle = dark; ctx.lineWidth = 3.2; ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(-40, -6);
        ctx.quadraticCurveTo(-55, 2, -52 + Math.sin(simTime * 6 + e.id) * 3, 21);
        ctx.stroke();
        ctx.fillStyle = '#1e293b';
        ctx.beginPath(); ctx.ellipse(-52 + Math.sin(simTime * 6 + e.id) * 3, 23, 3.2, 5, 0.2, 0, 6.283); ctx.fill();

        // 2 chân sau (tối màu tạo chiều sâu 2.5D)
        drawLeg(-35 - step * 0.5, 9, 15, 35, dark);
        drawLeg(11 + step * 0.5, 9 + stompOff, 15, 35, dark);

        // Thân voi to khỏe + bóng 3D
        ctx.fillStyle = flash ? '#fff' : col;
        ctx.strokeStyle = '#0f172a';
        ctx.lineWidth = 1.9;
        ctx.beginPath();
        ctx.moveTo(-44, -2);
        ctx.quadraticCurveTo(-40, -32, -8, -34);
        ctx.quadraticCurveTo(24, -36, 40, -18);
        ctx.quadraticCurveTo(44, 14, 18, 22);
        ctx.quadraticCurveTo(-18, 26, -38, 12);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // Bóng bụng dưới
        if (!flash) {
          ctx.fillStyle = 'rgba(15,23,42,.22)';
          ctx.beginPath(); ctx.ellipse(-4, 14, 34, 9, 0, 0, Math.PI); ctx.fill();
        }

        // Thảm yên chiến voi (War Saddle) theo màu phe + viền vàng
        ctx.fillStyle = saddleCol;
        ctx.strokeStyle = '#facc15';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(-22, -32);
        ctx.quadraticCurveTo(0, -35, 18, -30);
        ctx.lineTo(14, 4);
        ctx.lineTo(-18, 4);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        // Đai da chéo trước ngực & hoa văn vàng
        ctx.strokeStyle = '#fbbf24'; ctx.lineWidth = 1.6;
        ctx.beginPath(); ctx.moveTo(-14, -14); ctx.lineTo(10, -14); ctx.stroke();
        ctx.fillStyle = '#fde047';
        ctx.beginPath(); ctx.arc(-2, -14, 3, 0, 6.283); ctx.fill();

        // 2 chân trước (sáng màu)
        drawLeg(-28 + step * 0.5, 11, 16, 33, col);
        drawLeg(18 - step * 0.5, 11 + stompOff, 16, 33, col);

        // Đầu voi chiến (trán gồ + má sâu)
        ctx.fillStyle = col;
        ctx.strokeStyle = '#0f172a';
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.moveTo(24, -26);
        ctx.quadraticCurveTo(36, -42, 54, -32);
        ctx.quadraticCurveTo(66, -24, 62, -4);
        ctx.quadraticCurveTo(50, 8, 30, 4);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // Vòi voi thuôn nhọn có nếp nhăn ngang
        ctx.fillStyle = col;
        ctx.strokeStyle = '#0f172a';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(57, -14);
        ctx.quadraticCurveTo(78, -8 + trunkLift * 0.5, 73, 24 + trunkLift);
        ctx.quadraticCurveTo(66, 28 + trunkLift, 61, 21 + trunkLift);
        ctx.quadraticCurveTo(62, -2 + trunkLift * 0.4, 49, -2);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        // Gờ nhăn trên vòi
        ctx.strokeStyle = mid; ctx.lineWidth = 1.2;
        for (let k = 0; k < 4; k++) {
          const yy = -4 + k * 6 + trunkLift * (k * 0.16);
          ctx.beginPath(); ctx.moveTo(60, yy); ctx.lineTo(68, yy - 1); ctx.stroke();
        }

        // Ngà voi cong vút sắc nhọn + vòng vàng chiến binh
        ctx.fillStyle = '#fef9c3';
        ctx.strokeStyle = '#78350f';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(49, -1);
        ctx.quadraticCurveTo(72, 4, 86, -12);
        ctx.quadraticCurveTo(74, 13, 47, 8);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        // Vòng đồng/vàng bịt ngà
        ctx.fillStyle = '#f59e0b';
        ctx.beginPath(); ctx.roundRect(62, -2, 4.5, 11, 1); ctx.fill();

        // Tai voi rộng lượn sóng + lòng tai tối
        ctx.fillStyle = mid;
        ctx.strokeStyle = '#0f172a';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(30, -24);
        ctx.quadraticCurveTo(10, -28, 12, -2);
        ctx.quadraticCurveTo(16, 12, 34, 6);
        ctx.quadraticCurveTo(39, -10, 30, -24);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = 'rgba(15,23,42,.28)';
        ctx.beginPath(); ctx.ellipse(24, -8, 6.5, 10, 0.15, 0, 6.283); ctx.fill();

        // Mắt sắc & mày voi chiến
        ctx.strokeStyle = '#0f172a'; ctx.lineWidth = 1.6;
        ctx.beginPath(); ctx.moveTo(44, -22); ctx.lineTo(52, -20); ctx.stroke();
        ctx.fillStyle = e.chargeTimer > 0 ? '#ef4444' : '#0f172a';
        ctx.beginPath(); ctx.arc(49, -17, 2.7, 0, 6.283); ctx.fill();
        ctx.fillStyle = '#ffffff';
        ctx.beginPath(); ctx.arc(49.8, -17.8, 0.9, 0, 6.283); ctx.fill();

        ctx.restore();
      }
    },
  });
})();