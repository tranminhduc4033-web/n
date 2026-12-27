'use strict';

(() => {
  function hasBubble(f) {
    if (!f || !f.armor || f.pixelTimer > 0) return false;
    return ['head', 'torso', 'lArm', 'rArm'].some(pk => f.armor[pk].id === 'bubbleArmor' && f.armor[pk].dur > 0 && f.armor[pk].assembled);
  }

  Registry.registerArmor({
    id: 'bubbleArmor',
    name: 'Giáp Bóng Khí (Nảy Bay)',
    parts: ['head', 'torso', 'lArm', 'rArm'],
    dur: 10,
    dmgRed: 0.55,
    spdPen: 0.08,
    atkSpdPen: 0,
    color: '#38bdf8',
    acc: '#e0f2fe',
    getPowerScore(cfg) {
      let c = 0;
      for (const pk of ['head', 'torso', 'lArm', 'rArm']) if (cfg.armors && cfg.armors[pk] === 'bubbleArmor') c++;
      return c * 3;
    },
    onIncomingDamage(atk, def, ctx) {
      if (ctx.phase === 'pre' && hasBubble(def) && !ctx.isDot) {
        ctx.kbx *= 2.2;
        ctx.kby = Math.min(ctx.kby * 1.9, -7);
        playSFX('boing');
      }
      return false;
    },
    onDrawFighter(ctx, f) {
      if (f.voidDead || !hasBubble(f)) return;
      const s = f.scale;
      ctx.save();
      ctx.fillStyle = 'rgba(125,211,252,.18)';
      ctx.strokeStyle = 'rgba(224,242,254,.72)';
      ctx.lineWidth = 2 * s;
      if (f.armor.torso.id === 'bubbleArmor' && f.armor.torso.dur > 0) {
        ctx.beginPath(); ctx.arc(f.chest.x, f.chest.y + 10 * s, 26 * s, 0, 6.283); ctx.fill(); ctx.stroke();
      }
      if (f.armor.head.id === 'bubbleArmor' && f.armor.head.dur > 0) {
        ctx.beginPath(); ctx.arc(f.head.x, f.head.y, f.head.r * 1.55, 0, 6.283); ctx.fill(); ctx.stroke();
      }
      ctx.restore();
    },
  });
})();