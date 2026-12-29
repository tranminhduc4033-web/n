'use strict';

// ================================================================
// SKILL: ĐỒ TỂ (+50% Crit, +100% Crit Dmg, ưu tiên Đầu/Thân, cầm sẵn vũ khí)
// ================================================================
(() => {
  Registry.registerSkill({
    id: 'butcher',
    name: 'Đồ Tể',
    cat: 'advanced',
    mp: 0,
    cd: 999,
    passive: true,
    getPowerScore(cfg) {
      return cfg.skills.includes('butcher') ? 44 : 0;
    },
    onInitFighter(fighter) {
      if (fighter.weaponId === 'none' && WMAP && WMAP.butcherCleaver) {
        fighter.weaponId = 'butcherCleaver';
      }
    },
    onUpdatePassive(f, all, dt) {
      if (f.skills.has('butcher') && !f.dead && !f.voidDead && f.pixelTimer <= 0 && Math.random() < 1 - Math.exp(-8 * dt)) spawnParts(f.rHand.x, f.rHand.y, '#dc2626', 1, 1.5, 16, 2.4);
    },
	onDrawFighter(ctx, f) {
      if (!f.skills.has('butcher') || f.voidDead || f.pixelTimer > 0) return;
      if (f.eatenParts && f.eatenParts.torso) return;
      const s = f.scale, mx = (f.hip.x + f.chest.x) * 0.5, my = (f.hip.y + f.chest.y) * 0.5;
      const ang = Math.atan2(f.chest.y - f.hip.y, f.chest.x - f.hip.x) + Math.PI / 2;

      ctx.save();
      ctx.translate(mx, my);
      ctx.rotate(ang);
      if (f.facing === -1) ctx.scale(-1, 1);

      // Dây đeo cổ & dây buộc eo tạp dề
      ctx.strokeStyle = '#cbd5e1';
      ctx.lineWidth = 2 * s;
      ctx.beginPath();
      ctx.moveTo(-4 * s, -13 * s); ctx.lineTo(-2 * s, -19 * s); ctx.lineTo(6 * s, -13 * s);
      ctx.moveTo(-7 * s, 1 * s); ctx.lineTo(8 * s, 1 * s);
      ctx.stroke();

      // Thân tạp dề trắng phủ từ ngực xuống quá hông
      ctx.fillStyle = '#f1f5f9';
      ctx.strokeStyle = '#334155';
      ctx.lineWidth = 1.6 * s;
      ctx.beginPath();
      ctx.moveTo(-5 * s, -13 * s);
      ctx.lineTo(7 * s, -13 * s);
      ctx.lineTo(9 * s, 1 * s);
      ctx.lineTo(12 * s, 24 * s);
      ctx.lineTo(-7 * s, 24 * s);
      ctx.lineTo(-6 * s, 1 * s);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Vết máu loang trên tạp dề trắng
      ctx.fillStyle = '#b91c1c';
      ctx.beginPath();
      ctx.ellipse(2 * s, 2 * s, 5.5 * s, 4 * s, 0.3, 0, 6.283);
      ctx.ellipse(4 * s, 13 * s, 4.5 * s, 6.5 * s, -0.2, 0, 6.283);
      ctx.arc(-1 * s, -5 * s, 2.6 * s, 0, 6.283);
      ctx.fill();
      ctx.fillStyle = '#ef4444';
      ctx.beginPath();
      ctx.arc(4 * s, 5 * s, 1.8 * s, 0, 6.283);
      ctx.arc(1 * s, 17 * s, 2.2 * s, 0, 6.283);
      ctx.fill();
      ctx.restore();

      // Tay dính máu & giọt máu rơi
      ctx.save();
      ctx.fillStyle = '#dc2626';
      ctx.beginPath();
      ctx.arc(f.rHand.x, f.rHand.y, 3.6 * s, 0, 6.283);
      ctx.fill();
      ctx.restore();
    },
    onCalcStat(fighter, key, val) {
      if (key === 'critRate') return val + 50;
      if (key === 'critDamage') return val + 100;
      return val;
    },
    onPickHitPart(attacker, defender, defaultPart) {
      if (!defender || !defender.parts) return defaultPart;
      const headOk = defender.parts.head && defender.parts.head.hp > 0;
      const torsoOk = defender.parts.torso && defender.parts.torso.hp > 0;
      if (headOk && torsoOk) return Math.random() < 0.5 ? 'head' : 'torso';
      if (headOk) return 'head';
      if (torsoOk) return 'torso';
      return defaultPart;
    },
    getHUDTags(fighter) {
      return fighter.skills.has('butcher') ? ' 🔪' : '';
    },
  });
})();
