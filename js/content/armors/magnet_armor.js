'use strict';

// ================================================================
// ARMOR: GIÁP NAM CHÂM (Hút giáp & vũ khí + tia & vòng từ trường)
// ================================================================
(() => {
  const flying = [];
  const pulses = [];

  function hasMagnetArmor(f) {
    if (!f || f.dead || f.voidDead || f.corpseEaten || f.pixelTimer > 0) return false;
    return PART_KEYS.some(pk => f.armor[pk].id === 'magnetArmor' && f.armor[pk].dur > 0 && f.armor[pk].assembled);
  }

  function dropStoredItems(f) {
    const d = f.pluginData;
    if (d._magOrbitWeapons && d._magOrbitWeapons.length) {
      for (const w of d._magOrbitWeapons) {
        droppedWeapons.push({ id: w.id, x: f.hip.x + rand(-20, 20), y: f.hip.y - 10, vx: rand(-5, 5), vy: -6, rot: 0, vrot: 0.2, pickupCd: 0.4, grounded: false });
      }
      d._magOrbitWeapons.length = 0;
    }
    if (d._magOrbitArmors) d._magOrbitArmors.length = 0;
  }

  Registry.registerArmor({
    id: 'magnetArmor',
    name: 'Giáp Nam Châm',
    parts: PART_KEYS,
    dur: 12,
    dmgRed: 0.26,
    spdPen: 0.05,
    atkSpdPen: 0,
    color: '#dc2626',
    acc: '#38bdf8',
    getPowerScore(cfg) {
      let c = 0;
      for (const pk of PART_KEYS) if (cfg.armors && cfg.armors[pk] === 'magnetArmor') c++;
      return c * 4;
    },
    onStartMatch() {
      flying.length = 0;
      pulses.length = 0;
    },
    onInitFighter(f) {
      f.pluginData._magOrbitArmors = [];
      f.pluginData._magOrbitWeapons = [];
      f.pluginData._magArmorCd = 0.8;
      f.pluginData._magStealBackCd = 0;
    },
    onUpdatePassive(fighter, all, dt) {
      const d = fighter.pluginData;
      if (!d._magOrbitArmors) d._magOrbitArmors = [];
      if (!d._magOrbitWeapons) d._magOrbitWeapons = [];
      d._magStealBackCd = Math.max(0, (d._magStealBackCd || 0) - dt);

      if (fighter.dead || !hasMagnetArmor(fighter)) {
        dropStoredItems(fighter);
        return;
      }

      // 1. Hút vũ khí rơi trên sàn
      for (let i = droppedWeapons.length - 1; i >= 0; i--) {
        const dw = droppedWeapons[i];
        if (dw.pickupCd > 0) continue;
        if (dist(fighter.hip.x, fighter.hip.y, dw.x, dw.y) < 360) {
          flying.push({ kind: 'weapon', id: dw.id, x: dw.x, y: dw.y, owner: fighter, color: (WMAP[dw.id] && WMAP[dw.id].color) || '#fde047' });
          pulses.push({ x1: dw.x, y1: dw.y, owner: fighter, life: 0.36, maxLife: 0.36 });
          droppedWeapons.splice(i, 1);
        }
      }

      // 2. Định kỳ hút giáp hoặc vũ khí từ kẻ địch gần đó
      d._magArmorCd = Math.max(0, (d._magArmorCd || 0) - dt);
      if (d._magArmorCd <= 0) {
        const ens = all.filter(o => o !== fighter && !o.dead && !Registry.isFriendly(fighter, o))
          .sort((a, b) => dist(fighter.hip.x, fighter.hip.y, a.hip.x, a.hip.y) - dist(fighter.hip.x, fighter.hip.y, b.hip.x, b.hip.y));
        const tgt = ens[0];
        if (tgt && dist(fighter.hip.x, fighter.hip.y, tgt.hip.x, tgt.hip.y) < 320 && (tgt.pluginData._magStealBackCd || 0) <= 0) {
          d._magArmorCd = 1.25;
          const worn = PART_KEYS.filter(pk => tgt.armor[pk].id !== 'none' && tgt.armor[pk].id !== 'magnetArmor' && tgt.armor[pk].dur > 0 && tgt.armor[pk].assembled);
          if (worn.length) {
            const pk = worn[Math.floor(Math.random() * worn.length)];
            const ar = tgt.armor[pk];
            const anc = tgt.partAnchor(pk);
            flying.push({ kind: 'armor', id: ar.id, pk, dur: ar.dur, maxDur: ar.maxDur, timer: ar.timer, x: anc.x, y: anc.y, owner: fighter, color: (AMAP[ar.id] && AMAP[ar.id].color) || '#94a3b8' });
            pulses.push({ x1: anc.x, y1: anc.y, owner: fighter, life: 0.42, maxLife: 0.42 });
            tgt.armor[pk] = { id: 'none', dur: 0, maxDur: 0, assembled: true, crits: 0, timer: 0 };
            playSFX('repulsor');
          } else if (tgt.weaponId !== 'none' && tgt.weaponId !== 'magnet') {
            const wid = tgt.weaponId;
            tgt.weaponId = 'none'; tgt.weaponUpgraded = false; tgt.divineShieldActive = false;
            tgt.divineBowShield = false;
            tgt.divineBowAimTimer = 0;
            tgt.divineBowAimTarget = null;
            flying.push({ kind: 'weapon', id: wid, x: tgt.rHand.x, y: tgt.rHand.y, owner: fighter, color: (WMAP[wid] && WMAP[wid].color) || '#fde047' });
            pulses.push({ x1: tgt.rHand.x, y1: tgt.rHand.y, owner: fighter, life: 0.42, maxLife: 0.42 });
            playSFX('repulsor');
          }
        }
      }

      // 3. Đứa khác đi tới sát thì lấy lại được giáp / vũ khí
      const orbA = d._magOrbitArmors || [];
      const orbW = d._magOrbitWeapons || [];
      if (orbA.length || orbW.length) {
        for (const o of all) {
          if (o === fighter || o.dead || (o.pluginData._magStealBackCd || 0) > 0) continue;
          if (dist(o.hip.x, o.hip.y, fighter.hip.x, fighter.hip.y) < 56 * Math.max(o.scale, fighter.scale)) {
            if (orbW.length && o.weaponId === 'none' && o.canUse('rArm') && Registry.canPickupWeapon(o)) {
              const wObj = orbW.pop();
              o.weaponId = wObj.id;
              o.divineShieldActive = (wObj.id === 'divineShield');
              o.pluginData._magStealBackCd = 2.0;
              playSFX('snap');
              break;
            }
            if (orbA.length && !o.skills.has('plantMan')) {
              const idx = orbA.findIndex(a => o.armor[a.pk].id === 'none' || o.armor[a.pk].dur <= 0);
              if (idx < 0) continue;
              const aObj = orbA.splice(idx, 1)[0];
              o.armor[aObj.pk] = { id: aObj.id, dur: aObj.dur, maxDur: aObj.maxDur, assembled: true, crits: 0, timer: aObj.id === 'timeBombArmor' ? (aObj.timer > 0 ? aObj.timer : rand(5, 13)) : 0 };
              o.pluginData._magStealBackCd = 2.0;
              playSFX('armor');
              break;
            }
          }
        }
      }
    },
    onIncomingDamage(atk, def, ctx) {
      if (ctx.phase !== 'scale' || !def || ctx.ignoreArmor || ctx.isBloodSkill || ctx.pierceAll || ctx.isDot) return false;
      const orbA = def.pluginData._magOrbitArmors;
      if (!orbA || !orbA.length) return false;
      const piece = orbA[0];
      const defInfo = AMAP[piece.id];
      if (!defInfo) return false;

      if (defInfo.absorbPhys && ctx.isPhysical) {
        ctx.dmg = 0;
      } else {
        ctx.dmg = Math.max(1, ctx.dmg * (1 - defInfo.dmgRed));
      }
      piece.dur -= 0.5;
      playSFX('armor');
      if (piece.dur <= 0) {
        orbA.shift();
        spawnArmorShards(def.chest.x, def.chest.y, defInfo.color, 7);
        playSFX('armorBreak');
      }
      return false;
    },
    onUpdateWorld(dt) {
      for (let i = pulses.length - 1; i >= 0; i--) {
        const pl = pulses[i];
        pl.life -= dt;
        if (pl.life <= 0 || !pl.owner || pl.owner.dead) pulses.splice(i, 1);
      }
      for (let i = flying.length - 1; i >= 0; i--) {
        const it = flying[i];
        if (!it.owner || it.owner.dead) {
          if (it.kind === 'weapon') droppedWeapons.push({ id: it.id, x: it.x, y: it.y, vx: 0, vy: -2, rot: 0, vrot: 0.1, pickupCd: 0.3, grounded: false });
          flying.splice(i, 1);
          continue;
        }
        const dx = it.owner.chest.x - it.x, dy = it.owner.chest.y - it.y, d = Math.hypot(dx, dy) || 1;
        it.x += (dx / d) * Math.min(d, 15);
        it.y += (dy / d) * Math.min(d, 15);
        if (d < 24) {
          const pd = it.owner.pluginData;
          if (!pd) { flying.splice(i, 1); continue; }
          if (!pd._magOrbitArmors) pd._magOrbitArmors = [];
          if (!pd._magOrbitWeapons) pd._magOrbitWeapons = [];
          if (it.kind === 'weapon') {
            if (it.owner.weaponId === 'none' && it.owner.canUse('rArm')) {
              it.owner.weaponId = it.id;
              it.owner.divineShieldActive = (it.id === 'divineShield');
            } else {
              pd._magOrbitWeapons.push({ id: it.id, ang: rand(0, 6.28) });
            }
          } else {
            pd._magOrbitArmors.push({ id: it.id, pk: it.pk, dur: it.dur, maxDur: it.maxDur, timer: it.timer, ang: rand(0, 6.28) });
          }
          playSFX('snap');
          flying.splice(i, 1);
        }
      }
    },
    onDrawWorld(ctx) {
      // Tia sóng từ trường xanh-đỏ khi đang hút đồ
      for (const pl of pulses) {
        if (!pl.owner || pl.owner.dead) continue;
        const a = clamp(pl.life / pl.maxLife, 0, 1);
        const x2 = pl.owner.chest.x, y2 = pl.owner.chest.y;
        const mx = (pl.x1 + x2) * 0.5, my = (pl.y1 + y2) * 0.5 - 24;
        ctx.save();
        ctx.globalAlpha = a * 0.9;
        ctx.strokeStyle = '#38bdf8';
        ctx.lineWidth = 3 * a + 1;
        ctx.setLineDash([10, 6]);
        ctx.beginPath(); ctx.moveTo(pl.x1, pl.y1); ctx.quadraticCurveTo(mx, my, x2, y2); ctx.stroke();
        ctx.strokeStyle = '#ef4444';
        ctx.lineDashOffset = 8;
        ctx.lineWidth = 1.8 * a + 0.8;
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.strokeStyle = '#7dd3fc';
        ctx.lineWidth = 2.4 * a;
        ctx.beginPath(); ctx.arc(pl.x1, pl.y1, 12 + (1 - a) * 28, 0, 6.283); ctx.stroke();
        ctx.restore();
      }
      // Vật thể giáp / vũ khí đang bị hút bay vào người
      for (const it of flying) {
        ctx.save();
        ctx.translate(it.x, it.y);
        ctx.strokeStyle = 'rgba(56,189,248,.75)';
        ctx.lineWidth = 2;
        ctx.beginPath(); ctx.arc(0, 0, 14 + Math.sin(simTime * 20) * 2, 0, 6.283); ctx.stroke();
        ctx.fillStyle = it.color;
        ctx.strokeStyle = '#7dd3fc';
        ctx.lineWidth = 2;
        ctx.fillRect(-10, -5, 20, 10);
        ctx.strokeRect(-10, -5, 20, 10);
        ctx.restore();
      }
    },
    onDrawFighter(ctx, f) {
      if (!f || f.voidDead || f.pixelTimer > 0 || f.corpseEaten) return;
      const cx = f.chest.x, cy = f.chest.y + 8 * f.scale;
      const invAlpha = (!f.dead && f.isInvisible && f.isInvisible()) ? 0.14 : 1;

      if (hasMagnetArmor(f)) {
        const rot = simTime * 2.4;
        ctx.save();
        ctx.globalAlpha = invAlpha;
        ctx.lineWidth = 2 * f.scale;
        ctx.setLineDash([8 * f.scale, 10 * f.scale]);
        ctx.strokeStyle = 'rgba(56,189,248,.58)';
        ctx.beginPath(); ctx.arc(cx, cy, 38 * f.scale, rot, rot + Math.PI); ctx.stroke();
        ctx.strokeStyle = 'rgba(239,68,68,.58)';
        ctx.beginPath(); ctx.arc(cx, cy, 38 * f.scale, rot + Math.PI, rot + Math.PI * 2); ctx.stroke();
        ctx.restore();
      }

      const orbA = f.pluginData._magOrbitArmors || [];
      const orbW = f.pluginData._magOrbitWeapons || [];
      if (!orbA.length && !orbW.length) return;

      ctx.save();
      ctx.globalAlpha = invAlpha;
      orbA.forEach((a, i) => {
        const ang = simTime * 2.6 + a.ang + i * 1.1;
        const ox = cx + Math.cos(ang) * 32 * f.scale;
        const oy = cy + Math.sin(ang) * 26 * f.scale;
        const info = AMAP[a.id];
        ctx.fillStyle = info ? info.color : '#94a3b8';
        ctx.strokeStyle = info ? info.acc : '#e2e8f0';
        ctx.lineWidth = 1.6;
        ctx.fillRect(ox - 7, oy - 7, 14, 14);
        ctx.strokeRect(ox - 7, oy - 7, 14, 14);
      });
      orbW.forEach((w, i) => {
        const ang = -simTime * 2.2 + w.ang + i * 1.4;
        const ox = cx + Math.cos(ang) * 40 * f.scale;
        const oy = cy + Math.sin(ang) * 30 * f.scale;
        ctx.save();
        ctx.translate(ox, oy);
        ctx.rotate(ang + 1.2);
        ctx.fillStyle = (WMAP[w.id] && WMAP[w.id].color) || '#fde047';
        ctx.fillRect(-11, -3, 22, 6);
        ctx.restore();
      });
      ctx.restore();
    },
  });
})();