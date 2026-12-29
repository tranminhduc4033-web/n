'use strict';

// ================================================================
// SKILL: THẰNG HỀ (Nhảy lây 5s + buff ×1.5, +30% né, Ảo Thuật hoa rơi)
// ================================================================
(() => {
  const flowers = [];

  function spawnFlower(x, y) {
    flowers.push({
      x, y,
      vx: rand(-2.5, 2.5),
      vy: rand(-5, -2),
      rot: rand(0, 6),
      vr: rand(-0.15, 0.15),
      col: ['#f43f5e', '#facc15', '#38bdf8', '#c084fc', '#fb923c'][Math.floor(Math.random() * 5)],
      life: 2.6,
    });
  }

  Registry.registerSkill({
    id: 'clown',
    name: 'Thằng Hề',
    cat: 'advanced',
    mp: 0,
    cd: 999,
    passive: true,
    getPowerScore(cfg) {
      return cfg.skills.includes('clown') ? 56 : 0;
    },
    onStartMatch() {
      flowers.length = 0;
    },
    onCalcStat(fighter, key, val) {
      if (key === 'dodgeRate') return Math.min(98, val + 30);
      const mult = fighter.pluginData._clownMult || 1;
      if (mult > 1 && ['damage', 'speed', 'attackSpeed', 'defense', 'critRate', 'kbResist', 'tenacity'].includes(key)) {
        return val * mult;
      }
      return val;
    },
    onUpdatePassive(fighter, all, dt) {
      if (fighter.dead) return;
      const d = fighter.pluginData;
      // Nạn nhân bị dính nhảy theo 5s
      if (d._clownBounce > 0) {
        d._clownBounce = Math.max(0, d._clownBounce - dt);
        d._clownHopCd = Math.max(0, (d._clownHopCd || 0) - dt);
        if (d._clownHopCd <= 0 && !isGravityRoom && fighter.isGrounded()) {
          d._clownHopCd = 0.34;
          for (const n of fighter.nodes) addV(n, rand(-3.5, 3.5), -9.2);
          spawnPopup(fighter.head.x, fighter.head.y - 22, 'NHẢY THEO!', '#f472b6', 11);
        }
      }
      if (!fighter.skills.has('clown')) return;
      d._clownMagicCd = Math.max(0, (d._clownMagicCd || 0) - dt);
      if (!d._clownTouched) d._clownTouched = new Set();

      const untouched = all.filter(o => o !== fighter && !o.dead && !Registry.isFriendly(fighter, o) && !d._clownTouched.has(o.id));
      if (untouched.length > 0 && fighter.stun <= 0 && fighter.absoluteStunTimer <= 0) {
        d._clownHopSelfCd = Math.max(0, (d._clownHopSelfCd || 0) - dt);
        if (d._clownHopSelfCd <= 0 && fighter.isGrounded()) {
          d._clownHopSelfCd = 0.42;
          const target = untouched[0];
          const dir = Math.sign(target.hip.x - fighter.hip.x) || 1;
          for (const n of fighter.nodes) addV(n, dir * 7.5, -10.5);
          playSFX('boing');
        }
        for (const o of untouched) {
          if (dist(fighter.hip.x, fighter.hip.y, o.hip.x, o.hip.y) < 52 * Math.max(fighter.scale, o.scale)) {
            d._clownTouched.add(o.id);
            d._clownMult = (d._clownMult || 1) * 1.5;
            if (!isGodLike(o)) o.pluginData._clownBounce = 5.0;
            spawnRing(fighter.hip.x, fighter.hip.y, '#f472b6', 90, 6);
            spawnPopup(fighter.head.x, fighter.head.y - 32, 'HỀ ×1.5 CHỈ SỐ!', '#f472b6', 16);
            playSFX('music');
          }
        }
      }
    },
    onIncomingDamage(atk, def, ctx) {
      if (ctx.phase !== 'pre' || !def || !def.skills || !def.skills.has('clown')) return false;
      if (ctx.pierceAll || ctx.isDot || ctx.isBloodSkill) return false;
      if ((def.pluginData._clownMagicCd || 0) <= 0) {
        def.pluginData._clownMagicCd = 5.0;
        spawnFlower(ctx.ix, ctx.iy);
        spawnPopup(def.head.x, def.head.y - 28, 'ẢO THUẬT 🌸!', '#f472b6', 14);
        playSFX('music');
        ctx.cancel = true;
        return true;
      }
      return false;
    },
    onUpdateWorld(dt, grav) {
      for (let i = flowers.length - 1; i >= 0; i--) {
        const fl = flowers[i];
        fl.life -= dt;
        fl.vy += (isGravityRoom ? 0.04 : grav * 0.25);
        fl.x += fl.vx + Math.sin(simTime * 6 + i) * 0.4;
        fl.y += fl.vy;
        fl.rot += fl.vr;
        const sy = getSurf(fl.x, fl.y);
        if (fl.y > sy - 5) { fl.y = sy - 5; fl.vy = 0; fl.vx *= 0.8; fl.vr *= 0.6; }
        if (fl.life <= 0) flowers.splice(i, 1);
      }
    },
    onDrawWorld(ctx) {
      for (const fl of flowers) {
        ctx.save();
        ctx.globalAlpha = clamp(fl.life, 0, 1);
        ctx.translate(fl.x, fl.y);
        ctx.rotate(fl.rot);
        ctx.fillStyle = fl.col;
        for (let p = 0; p < 5; p++) {
          const a = (p / 5) * 6.283;
          ctx.beginPath();
          ctx.ellipse(Math.cos(a) * 6, Math.sin(a) * 6, 4.5, 3.2, a, 0, 6.283);
          ctx.fill();
        }
        ctx.fillStyle = '#fef08a';
        ctx.beginPath();
        ctx.arc(0, 0, 3.2, 0, 6.283);
        ctx.fill();
        ctx.restore();
      }
    },
    onDrawFighter(ctx, f) {
      if (!f.skills.has('clown') || f.voidDead || (f.eatenParts && f.eatenParts.head)) return;
      const s = f.scale;
      ctx.save();
      ctx.translate(f.head.x, f.head.y);
      // Mũ hề chóp nhọn
      ctx.fillStyle = '#ec4899';
      ctx.strokeStyle = '#fde047';
      ctx.lineWidth = 1.6 * s;
      ctx.beginPath();
      ctx.moveTo(-10 * s, -f.head.r * 0.6);
      ctx.lineTo(0, -f.head.r - 18 * s);
      ctx.lineTo(10 * s, -f.head.r * 0.6);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#fde047';
      ctx.beginPath();
      ctx.arc(0, -f.head.r - 19 * s, 3.5 * s, 0, 6.283);
      ctx.fill();
      // Mũi đỏ
      ctx.fillStyle = '#ef4444';
      ctx.beginPath();
      ctx.arc(f.facing * f.head.r * 0.72, 2 * s, 3.4 * s, 0, 6.283);
      ctx.fill();
      ctx.restore();
    },
    getHUDTags(fighter) {
      return fighter.skills.has('clown') ? ' 🤡' : '';
    },
  });
})();