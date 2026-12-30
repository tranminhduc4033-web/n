'use strict';

// ================================================================
// SKILL: KHỦNG BỐ (Zoom cam · Mở cặp đặt bom 20s + xả súng · pháo hoa)
// ================================================================
(() => {
  const bombs = [];
  const fireworks = [];

  Registry.registerSkill({
    id: 'terrorist',
    name: 'Khủng Bố',
    cat: 'advanced',
    mp: 0,
    cd: 999,
    passive: true,
    getPowerScore(cfg) {
      return cfg.skills.includes('terrorist') ? 28 : 0;
    },
    onStartMatch() {
      bombs.length = 0;
      fireworks.length = 0;
    },
    onInitFighter(f) {
      f.pluginData._terUsed = false;
      f.pluginData._terDelay = rand(4.5, 10.5);
      f.pluginData._terSprayTimer = 0;
      f.pluginData._terShotCd = 0;
    },
    onUpdatePassive(fighter, all, dt) {
      if (!fighter.skills.has('terrorist') || fighter.dead) return;
      const d = fighter.pluginData;

      if (!d._terUsed) {
        d._terDelay -= dt;
        if (d._terDelay <= 0 && fighter.stun <= 0 && fighter.absoluteStunTimer <= 0 && !focusCam && !isGravityRoom) {
          d._terUsed = true;
          queueCam({ type: 'terroristIntro', fighter, timer: 2.5, maxTimer: 2.5, opened: false });
          spawnPopup(fighter.head.x, fighter.head.y - 34, '💼 KHỦNG BỐ XUẤT HIỆN...', '#f87171', 17);
        }
      }

      // Giai đoạn cầm súng trường bắn xung quanh sau khi mở cặp
      if ((d._terSprayTimer || 0) > 0 && fighter.stun <= 0 && fighter.absoluteStunTimer <= 0) {
        d._terSprayTimer -= dt;
        d._terShotCd = Math.max(0, (d._terShotCd || 0) - dt);
        if (d._terShotCd <= 0) {
          d._terShotCd = 0.14;
          const a = rand(-Math.PI * 0.95, 0.25);
          const mx = fighter.rHand.x + Math.cos(a) * 20;
          const my = fighter.rHand.y + Math.sin(a) * 20;
          projectiles.push({
            kind: 'bullet', x: mx, y: my,
            vx: Math.cos(a) * 22, vy: Math.sin(a) * 22,
            owner: fighter, life: 1.5, color: '#fde047', r: 3.5,
            dmg: Math.max(8, fighter.stat('damage') * 0.72),
          });
          playSFX('gun');
        }
      }
    },
    onApplyRagdoll(fighter) {
      if (!focusCam || focusCam.type !== 'terroristIntro' || focusCam.fighter !== fighter) return false;
      const t = 1 - focusCam.timer / focusCam.maxTimer;
      const s = fighter.scale, hx = fighter.hip.x, hy = fighter.hip.y;
      const sy = Math.min(FLOOR, getSurf(hx, hy));

      if (t < 0.55) {
        // Đi bộ tự nhiên ra giữa sân cầm cặp
        const dx = W / 2 - hx;
        fighter.facing = dx >= 0 ? 1 : -1;
        if (Math.abs(dx) > 14) addV(fighter.hip, fighter.facing * 2.1, 0);
        pullY(fighter.hip, sy - fighter.rFoot.r - 54.5 * s, 0.28, 0.34);
        pullRel(fighter.chest, fighter.hip, hx, hy - 34 * s, 0.26, 0.28, 0.45);
        pullRel(fighter.head, fighter.chest, fighter.chest.x, fighter.chest.y - 22 * s, 0.26, 0.28, 0.4);
        pullRel(fighter.rHand, fighter.chest, fighter.chest.x + fighter.facing * 16 * s, fighter.chest.y + 18 * s, 0.28, 0.24, 0.2);
      } else {
        // Cúi mở cặp & đặt bom hẹn giờ 20s
        if (!focusCam.opened) {
          focusCam.opened = true;
          const bx = clamp(hx + fighter.facing * 24, WALL_L + 60, WALL_R - 60);
          bombs.push({ x: bx, y: getSurf(bx, hy), life: 20.0, maxLife: 20.0, beepTick: 1.0, owner: fighter });
          playSFX('snap');
          spawnPopup(bx, getSurf(bx, hy) - 42, '💣 BOM HẸN GIỜ (20s)!!', '#ef4444', 18);
        }
        pullY(fighter.hip, sy - 28 * s, 0.25, 0.32);
        pullRel(fighter.chest, fighter.hip, hx + fighter.facing * 18 * s, hy - 18 * s, 0.26, 0.25, 0.35);
        pullRel(fighter.head, fighter.chest, fighter.chest.x + fighter.facing * 10 * s, fighter.chest.y - 10 * s, 0.25, 0.25, 0.25);
        pullRel(fighter.rHand, fighter.chest, hx + fighter.facing * 24 * s, sy - 8, 0.3, 0.24, 0.2);
      }
      return true;
    },
    onFocusCamDone(done) {
      if (done.type !== 'terroristIntro' || !done.fighter || done.fighter.dead) return;
      const f = done.fighter;
      if (f.weaponId === 'none') f.weaponId = 'rifle';
      f.pluginData._terSprayTimer = 5.5;
      spawnPopup(f.head.x, f.head.y - 34, '🔫 XẢ ĐẠN XUNG QUANH!!', '#fbbf24', 18);
    },
    onUpdateWorld(dt) {
      for (let i = bombs.length - 1; i >= 0; i--) {
        const b = bombs[i];
        b.life -= dt;
        b.beepTick -= dt;
        if (b.beepTick <= 0) {
          b.beepTick = b.life <= 5 ? 0.35 : 1.0;
          playSFX('snap');
        }
        if (b.life <= 0) {
          const colors = ['#ef4444', '#fde047', '#38bdf8', '#f472b6', '#4ade80', '#c084fc'];
          for (let k = 0; k < 6; k++) {
            fireworks.push({
              x: b.x, y: b.y - 14,
              vx: rand(-5.5, 5.5), vy: rand(-17, -12),
              col: colors[k], life: rand(0.45, 0.78),
            });
          }
          spawnPopup(b.x, b.y - 38, '🎆 PHÁO HOA!!', '#fde047', 22);
          bombs.splice(i, 1);
        }
      }
      for (let i = fireworks.length - 1; i >= 0; i--) {
        const fw = fireworks[i];
        fw.life -= dt;
        fw.x += fw.vx * dt * 60;
        fw.y += fw.vy * dt * 60;
        fw.vy += 0.32 * dt * 60;
        if (fw.life <= 0) {
          spawnRing(fw.x, fw.y, fw.col, 95, 4);
          spawnParts(fw.x, fw.y, fw.col, 26, 11, 28, 3.8);
          playSFX('explode');
          fireworks.splice(i, 1);
        }
      }
    },
    onDrawWorld(ctx) {
      for (const b of bombs) {
        ctx.save();
        ctx.translate(b.x, b.y);
        // Vali mở nắp
        ctx.fillStyle = '#1e293b';
        ctx.strokeStyle = '#64748b';
        ctx.lineWidth = 2;
        ctx.fillRect(-20, -14, 40, 14);
        ctx.strokeRect(-20, -14, 40, 14);
        ctx.fillStyle = '#0f172a';
        ctx.fillRect(-20, -32, 40, 16);
        ctx.strokeRect(-20, -32, 40, 16);
        // Khối thuốc nổ đỏ & đồng hồ đếm ngược
        ctx.fillStyle = '#dc2626';
        ctx.fillRect(-13, -12, 26, 9);
        ctx.fillStyle = '#090d16';
        ctx.fillRect(-11, -24, 22, 11);
        ctx.font = '900 10px monospace';
        ctx.textAlign = 'center';
        ctx.fillStyle = Math.floor(b.life * (b.life <= 5 ? 8 : 2)) % 2 ? '#ef4444' : '#fde047';
        ctx.fillText(Math.ceil(b.life) + 's', 0, -15);
        ctx.restore();
      }
      for (const fw of fireworks) {
        ctx.save();
        ctx.globalAlpha = Math.min(1, fw.life * 2);
        ctx.strokeStyle = fw.col; ctx.lineWidth = 3; ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(fw.x, fw.y);
        ctx.lineTo(fw.x - fw.vx * 0.18, fw.y - fw.vy * 0.18);
        ctx.stroke();
        ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(fw.x, fw.y, 3.2, 0, 6.283); ctx.fill();
        ctx.restore();
      }
    },
    onDrawFighter(ctx, f) {
      if (!focusCam || focusCam.type !== 'terroristIntro' || focusCam.fighter !== f || focusCam.opened) return;
      ctx.save();
      ctx.fillStyle = '#0f172a';
      ctx.strokeStyle = '#94a3b8';
      ctx.lineWidth = 2;
      ctx.fillRect(f.rHand.x - 12, f.rHand.y - 2, 24, 16);
      ctx.strokeRect(f.rHand.x - 12, f.rHand.y - 2, 24, 16);
      ctx.fillStyle = '#cbd5e1';
      ctx.fillRect(f.rHand.x - 4, f.rHand.y - 6, 8, 4);
      ctx.restore();
    },
    onDrawCutscene(ctx, fc) {
      if (fc.type !== 'terroristIntro') return false;
      return true;
    },
  });
})();