'use strict';

// ================================================================
// WEAPON: TIỀN (Ném mặt/đất -> Địch cúi nhặt bị -5% Dame; bản thân -5% MaxHP/lần)
// ================================================================
(() => {
  const bills = [];

  Registry.registerModule({
    id: 'moneyLureModule',
    onCalcStat(fighter, key, val) {
      const st = (fighter && fighter.pluginData && fighter.pluginData._moneyDebuff) || 0;
      if (st > 0 && key === 'damage') return Math.max(1, val * Math.max(0.1, 1 - st * 0.05));
      return val;
    },
    onUpdatePassive(fighter, all, dt) {
      const d = fighter.pluginData;
      if (isGodLike(fighter) || fighter.ridingDragon || fighter.inCocoon || fighter.inIronMaiden || fighter.netTimer > 0 || fighter.vineTimer > 0 || fighter.webSnaredTimer > 0 || fighter.pinnedWallTimer > 0 || fighter.dead || fighter.weaponId === 'money' || fighter.stun > 0 || fighter.absoluteStunTimer > 0 || fighter.freezeTimer > 0 || isGravityRoom) {
        d._luredBill = null;
        d._crouchPickTimer = 0;
        if (fighter.state === 'SHOELACE') fighter.state = 'RUN';
        return;
      }
      if (d._crouchPickTimer > 0) {
        d._crouchPickTimer -= dt;
        if (d._crouchPickTimer <= 0) {
          if (fighter.state === 'SHOELACE') fighter.state = 'RUN';
          if (d._luredBill) {
            const idx = bills.indexOf(d._luredBill);
            if (idx >= 0) bills.splice(idx, 1);
            d._luredBill = null;
            d._moneyDebuff = (d._moneyDebuff || 0) + 1;
            playSFX('snap');
            const pct = Math.min(90, d._moneyDebuff * 5);
            spawnPopup(fighter.head.x, fighter.head.y - 26, `NHẶT TIỀN (-${pct}% DAME)!`, '#4ade80', 13);
          }
        }
        return;
      }
      if (!bills.length) { d._luredBill = null; return; }
      const near = bills
        .filter(b => b.grounded && b.owner !== fighter && !Registry.isFriendly(b.owner, fighter) && dist(fighter.hip.x, fighter.hip.y, b.x, b.y) < 340)
        .sort((a, b) => dist(fighter.hip.x, fighter.hip.y, a.x, a.y) - dist(fighter.hip.x, fighter.hip.y, b.x, b.y))[0];
      d._luredBill = near || null;
      if (near) {
        const dx = near.x - fighter.hip.x;
        fighter.facing = dx >= 0 ? 1 : -1;
        if (Math.abs(dx) > 28 * fighter.scale) {
          addV(fighter.hip, fighter.facing * 1.15 * Math.min(3.5, fighter.stat('speed')), 0);
        } else {
          d._crouchPickTimer = 0.65;
          spawnPopup(fighter.head.x, fighter.head.y - 22, 'Ơ TIỀN KÌA!', '#fde047', 12);
        }
      }
    },
    onUpdateAI(fighter) {
      if ((fighter.pluginData._crouchPickTimer || 0) > 0 && !fighter.dead && fighter.stun <= 0) {
        fighter.state = 'SHOELACE';
        return true;
      }
      return false;
    },
    onApplyRagdoll(fighter) {
      if ((fighter.pluginData._crouchPickTimer || 0) <= 0 || fighter.dead || fighter.stun > 0) return false;
      const s = fighter.scale, f = fighter.facing, hx = fighter.hip.x, hy = fighter.hip.y;
      const sy = Math.min(FLOOR, getSurf(hx, hy));
      pullY(fighter.hip, sy - 24 * s, 0.24, 0.3);
      pullRel(fighter.chest, fighter.hip, hx + f * 24 * s, hy - 12 * s, 0.22, 0.24, 0.3);
      pullRel(fighter.head, fighter.chest, fighter.chest.x + f * 14 * s, fighter.chest.y - 5 * s, 0.22, 0.24, 0.25);
      if (fighter.canUse('rArm')) pullRel(fighter.rHand, fighter.chest, hx + f * 18 * s, sy - 5, 0.26, 0.24, 0.2);
      return true;
    },
  });

  Registry.registerWeapon({
    id: 'money',
    name: 'Tiền',
    type: 'ranged',
    range: 480,
    dmg: 0.4,
    kb: 0.2,
    cd: 1.65,
    color: '#22c55e',
    getPowerScore(cfg) {
      return cfg.weapon === 'money' ? 28 : 0;
    },
    onStartMatch() {
      bills.length = 0;
    },
    onInitFighter(f) {
      f.pluginData._moneyLeft = 20;
    },
    onFireRanged(fighter, opp) {
      const pd = fighter.pluginData;
      if (pd._moneyLeft === undefined) pd._moneyLeft = 20;
      if (pd._moneyLeft <= 0) {
        fighter.weaponId = 'none';
        spawnPopup(fighter.head.x, fighter.head.y - 24, 'HẾT TIỀN RỒI!', '#fca5a5', 14);
        return true;
      }
      pd._moneyLeft--;

      // Trừ 5% tổng máu vào máu hiện tại (vd: 10000/10000 -> 9500/10000)
      const maxTot = Math.max(1, fighter.totalMaxHp());
      const cost = maxTot * 0.05;
      for (const p of Object.values(fighter.parts)) {
        p.hp = Math.max(0.5, p.hp - cost * (p.max / maxTot));
      }
      if (fighter.pixelTimer > 0) {
        fighter.pixelHp = Math.max(1, fighter.pixelHp - cost);
        fighter.hp = Math.max(1, Math.round(fighter.pixelHp));
      } else {
        fighter.hp = Math.max(1, Math.round(fighter.totalHp()));
      }
      fighter.displayHp = fighter.hp;

      const d = dist(fighter.hip.x, fighter.hip.y, opp.hip.x, opp.hip.y);
      const close = d < 165;
      const tx = close ? opp.head.x : clamp(opp.hip.x + rand(-60, 60), WALL_L + 40, WALL_R - 40);
      const ty = close ? opp.head.y : FLOOR - 10;
      const a = Math.atan2(ty - fighter.rHand.y, tx - fighter.rHand.x);
      bills.push({
        owner: fighter, x: fighter.rHand.x, y: fighter.rHand.y,
        vx: Math.cos(a) * (close ? 15 : 11), vy: Math.sin(a) * (close ? 15 : 11) - (close ? 0 : 4),
        grounded: false, hitFace: !close, life: 14.0, rot: rand(-0.4, 0.4),
      });
      spawnPopup(fighter.head.x, fighter.head.y - 24, close ? 'ĐẬP TIỀN VÀO MẶT!' : 'RẢI TIỀN!', '#4ade80', 13);
      playSFX('slap');
      fighter.weaponCd = 1.65 / Math.max(0.5, fighter.stat('attackSpeed'));
      if (pd._moneyLeft <= 0) {
        fighter.weaponId = 'none';
        spawnPopup(fighter.head.x, fighter.head.y - 42, 'HẾT TIỀN (0/20)!', '#fca5a5', 13);
      }
      return true;
    },
    onUpdateWorld(dt, grav) {
      for (let i = bills.length - 1; i >= 0; i--) {
        const b = bills[i];
        b.life -= dt;
        if (!b.grounded) {
          b.vy += (isGravityRoom ? 0.04 : grav * 0.25);
          b.x += b.vx + Math.sin(simTime * 10 + i) * 0.4;
          b.y += b.vy;
          b.vx *= 0.96;
          b.rot += 0.08;
          if (!b.hitFace) {
            for (const f of fighters) {
              if (f === b.owner || f.dead || Registry.isFriendly(b.owner, f)) continue;
              if (dist(b.x, b.y, f.head.x, f.head.y) < f.head.r + 16) {
                b.hitFace = true;
                b.vx = (f.hip.x >= b.owner.hip.x ? 1 : -1) * 3;
                b.vy = 1;
                dealDamage(b.owner, f, 2, f.head.x, f.head.y, b.vx, -1, false, 'slap', 'TIỀN ĐẬP MẶT!', 'head', true);
                break;
              }
            }
          }
          const sy = getSurf(b.x, b.y);
          if (b.y >= sy - 4 && sy <= H) {
            b.y = sy - 4; b.vx = 0; b.vy = 0; b.grounded = true; b.rot = 0;
          }
        }
        if (b.life <= 0 || b.y > H + 40) bills.splice(i, 1);
      }
    },
    onDrawWorld(ctx) {
      for (const b of bills) {
        ctx.save();
        ctx.translate(b.x, b.y);
        ctx.rotate(b.rot);
        ctx.fillStyle = '#4ade80';
        ctx.strokeStyle = '#14532d';
        ctx.lineWidth = 1.4;
        ctx.fillRect(-10, -5, 20, 10);
        ctx.strokeRect(-10, -5, 20, 10);
        ctx.fillStyle = '#14532d';
        ctx.font = '900 8px monospace';
        ctx.textAlign = 'center';
        ctx.fillText('$', 0, 3);
        ctx.restore();
      }
    },
    onDrawWeapon(ctx, fighter, w, s) {
      ctx.fillStyle = '#22c55e';
      ctx.strokeStyle = '#14532d';
      ctx.lineWidth = 1.5 * s;
      ctx.fillRect(2 * s, -6 * s, 18 * s, 10 * s);
      ctx.strokeRect(2 * s, -6 * s, 18 * s, 10 * s);
      ctx.fillStyle = '#fde047';
      ctx.fillRect(9 * s, -6 * s, 4 * s, 10 * s);
    },
  });
})();