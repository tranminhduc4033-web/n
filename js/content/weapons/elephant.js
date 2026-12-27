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
      if (f !== self.owner && !f.dead) {
        out.push({ kind: 'fighter', ref: f, x: f.hip.x, y: f.hip.y, cx: f.chest.x, cy: f.chest.y, scale: f.scale });
      }
    }
    for (const d of dragons) {
      if (!d.dead && d.owner !== self.owner) {
        out.push({ kind: 'dragon', ref: d, x: d.x, y: d.y, cx: d.x, cy: d.y - 14, scale: 1.8 });
      }
    }
    for (const p of Registry.getActivePets()) {
      if (p !== self && !p.dead && p.owner !== self.owner) {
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
        if (this.dead || atk === this.owner) return;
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
          if (br.owner === e.owner || br.hitSet.has('el' + e.id)) continue;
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
        const col = e.hurtFlash > 0.25 ? '#ffffff' : '#64748b';
        const dark = e.hurtFlash > 0.25 ? '#e2e8f0' : '#475569';
        const stompOff = e.stompAnim > 0.35 ? -14 : 0;
        const step = Math.sin(e.walkPhase) * 8;

        ctx.strokeStyle = dark;
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.moveTo(-42, -6);
        ctx.quadraticCurveTo(-56, 4, -52, 20);
        ctx.stroke();

        ctx.fillStyle = dark;
        ctx.strokeStyle = '#0f172a';
        ctx.lineWidth = 1.8;
        ctx.fillRect(-34 - step * 0.5, 10, 16, 34);
        ctx.strokeRect(-34 - step * 0.5, 10, 16, 34);
        ctx.fillRect(10 + step * 0.5, 10 + stompOff, 16, 34);
        ctx.strokeRect(10 + step * 0.5, 10 + stompOff, 16, 34);

        ctx.fillStyle = col;
        ctx.beginPath();
        ctx.ellipse(-4, -4, 46, 30, 0, 0, 6.283);
        ctx.fill();
        ctx.stroke();

        ctx.fillRect(-28 + step * 0.5, 12, 17, 33);
        ctx.strokeRect(-28 + step * 0.5, 12, 17, 33);
        ctx.fillRect(18 - step * 0.5, 12 + stompOff, 17, 33);
        ctx.strokeRect(18 - step * 0.5, 12 + stompOff, 17, 33);

        ctx.beginPath();
        ctx.arc(40, -14, 24, 0, 6.283);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = dark;
        ctx.beginPath();
        ctx.ellipse(26, -12, 14, 20, 0.25, 0, 6.283);
        ctx.fill();
        ctx.stroke();

        ctx.strokeStyle = col;
        ctx.lineWidth = 11;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(58, -10);
        ctx.quadraticCurveTo(78, 8, 66, 26 + (e.chargeTimer > 0 ? -18 : 0));
        ctx.stroke();

        ctx.fillStyle = '#fef9c3';
        ctx.strokeStyle = '#78350f';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(52, -2);
        ctx.lineTo(78, -6);
        ctx.lineTo(72, 4);
        ctx.lineTo(50, 6);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = e.chargeTimer > 0 ? '#ef4444' : '#0f172a';
        ctx.beginPath();
        ctx.arc(48, -19, 3.2, 0, 6.283);
        ctx.fill();
        ctx.restore();
      }
    },
  });
})();