'use strict';

// ================================================================
// WEAPON: NAM CHÂM (Hút toàn bộ giáp & vũ khí kể cả Thần Binh -> thu nhỏ biến mất)
// ================================================================
(() => {
  const sucked = [];

  Registry.registerWeapon({
    id: 'magnet',
    name: 'Nam Châm',
    type: 'melee',
    range: 38,
    dmg: 0.72,
    kb: 0.85,
    cd: 0.44,
    color: '#ef4444',
    getPowerScore(cfg) {
      return cfg.weapon === 'magnet' ? 42 : 0;
    },
    onStartMatch() {
      sucked.length = 0;
    },
    onUpdatePassive(fighter, all, dt) {
      if (fighter.weaponId !== 'magnet' || fighter.dead || !fighter.canUse('rArm') || fighter.absoluteStunTimer > 0) return;

      // 1. Hút vũ khí rơi trên sàn
      for (let i = droppedWeapons.length - 1; i >= 0; i--) {
        const dw = droppedWeapons[i];
        sucked.push({
          kind: 'weapon', id: dw.id, x: dw.x, y: dw.y,
          scale: 1, rot: dw.rot || 0, owner: fighter,
          color: (WMAP[dw.id] && WMAP[dw.id].color) || '#fde047',
        });
        droppedWeapons.splice(i, 1);
      }

      // 2. Hút giáp & vũ khí (kể cả Thần Binh) từ kẻ địch
      const d = fighter.pluginData;
      d._magCd = Math.max(0, (d._magCd === undefined ? 0.9 : d._magCd) - dt);
      if (d._magCd <= 0) {
        const ens = all.filter(o => o !== fighter && !o.dead && !Registry.isFriendly(fighter, o))
          .sort((a, b) => dist(fighter.hip.x, fighter.hip.y, a.hip.x, a.hip.y) - dist(fighter.hip.x, fighter.hip.y, b.hip.x, b.hip.y));
        const tgt = ens[0];
        if (tgt && dist(fighter.hip.x, fighter.hip.y, tgt.hip.x, tgt.hip.y) < 460) {
          d._magCd = 1.05;
          if (tgt.weaponId !== 'none' && tgt.weaponId !== 'magnet') {
            const wid = tgt.weaponId;
            tgt.weaponId = 'none';
            tgt.weaponUpgraded = false;
            tgt.divineShieldActive = false;
            tgt.divineBowShield = false;
            tgt.divineBowAimTimer = 0;
            tgt.divineBowAimTarget = null;
            sucked.push({
              kind: 'weapon', id: wid, x: tgt.rHand.x, y: tgt.rHand.y,
              scale: 1, rot: 0, owner: fighter,
              color: (WMAP[wid] && WMAP[wid].color) || '#fde047',
            });
            playSFX('repulsor');
            spawnPopup(tgt.head.x, tgt.head.y - 26, `HÚT ${WMAP[wid] ? WMAP[wid].name.toUpperCase() : 'VŨ KHÍ'}!`, '#38bdf8', 13);
          } else {
            const worn = PART_KEYS.filter(pk => tgt.armor[pk].id !== 'none' && tgt.armor[pk].dur > 0 && tgt.armor[pk].assembled);
            if (worn.length) {
              const pk = worn[Math.floor(Math.random() * worn.length)];
              const aid = tgt.armor[pk].id;
              const anc = tgt.partAnchor(pk);
              tgt.armor[pk].id = 'none';
              tgt.armor[pk].dur = 0;
              sucked.push({
                kind: 'armor', id: aid, x: anc.x, y: anc.y,
                scale: 1, rot: 0, owner: fighter,
                color: (AMAP[aid] && AMAP[aid].color) || '#94a3b8',
              });
              playSFX('armorBreak');
              spawnPopup(tgt.head.x, tgt.head.y - 24, `HÚT GIÁP ${PART_LABELS[pk].toUpperCase()}!`, '#cbd5e1', 12);
            }
          }
        }
      }
    },
    onUpdateWorld(dt) {
      for (let i = sucked.length - 1; i >= 0; i--) {
        const it = sucked[i];
        if (!it.owner || it.owner.dead || it.owner.weaponId !== 'magnet') {
          if (it.kind === 'weapon') {
            droppedWeapons.push({ id: it.id, x: it.x, y: it.y, vx: rand(-2, 2), vy: -3, rot: it.rot, vrot: 0.1, pickupCd: 0.3, grounded: false });
          }
          sucked.splice(i, 1);
          continue;
        }
        const tx = it.owner.rHand.x, ty = it.owner.rHand.y;
        const dx = tx - it.x, dy = ty - it.y, d = Math.hypot(dx, dy) || 1;
        it.x += (dx / d) * Math.min(d, 15.5);
        it.y += (dy / d) * Math.min(d, 15.5);
        it.rot += 0.28;
        it.scale = clamp(d / 160, 0.08, 1);
        if (d < 18) {
          spawnSparks(tx, ty, 0, -1, it.color, 6, 6);
          sucked.splice(i, 1);
        }
      }
    },
    onDrawWorld(ctx) {
      for (const it of sucked) {
        ctx.save();
        ctx.translate(it.x, it.y);
        ctx.rotate(it.rot);
        ctx.scale(it.scale, it.scale);
        ctx.fillStyle = it.color;
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 2;
        if (it.kind === 'weapon') {
          ctx.fillRect(-14, -4, 28, 8);
          ctx.strokeRect(-14, -4, 28, 8);
        } else {
          ctx.fillRect(-10, -10, 20, 20);
          ctx.strokeRect(-10, -10, 20, 20);
        }
        ctx.restore();
      }
    },
    onDrawWeapon(ctx, fighter, w, s) {
      ctx.fillStyle = '#334155';
      ctx.fillRect(-5 * s, -2.5 * s, 9 * s, 5 * s);
      ctx.lineCap = 'butt';
      ctx.strokeStyle = '#ef4444'; ctx.lineWidth = 5.5 * s;
      ctx.beginPath();
      ctx.arc(13 * s, 0, 9.5 * s, Math.PI, Math.PI * 1.5);
      ctx.lineTo(23 * s, -9.5 * s);
      ctx.stroke();
      ctx.strokeStyle = '#3b82f6';
      ctx.beginPath();
      ctx.arc(13 * s, 0, 9.5 * s, Math.PI, Math.PI * 0.5, true);
      ctx.lineTo(23 * s, 9.5 * s);
      ctx.stroke();
      ctx.fillStyle = '#e2e8f0';
      ctx.fillRect(21 * s, -12.5 * s, 6 * s, 6 * s);
      ctx.fillRect(21 * s, 6.5 * s, 6 * s, 6 * s);
      if (Math.random() < 0.35) {
        ctx.strokeStyle = 'rgba(56,189,248,.65)';
        ctx.lineWidth = 1.6 * s;
        ctx.beginPath();
        ctx.arc(28 * s, 0, 10 * s, -0.7, 0.7);
        ctx.stroke();
      }
    },
  });
})();