'use strict';

// ================================================================
// SKILL: SỔ TỬ THẦN (Viết 15s -> 1 đứa chết ngẫu nhiên; bị đánh -> CD 10s)
// ================================================================
(() => {
  Registry.registerSkill({
    id: 'deathNote',
    name: 'Sổ Tử Thần (15s · CD 10s)',
    cat: 'evolution',
    mp: 0,
    cd: 999,
    passive: true,
    getPowerScore(cfg) {
      return cfg.skills.includes('deathNote') ? 70 : 0;
    },
    onInitFighter(fighter) {
      fighter.pluginData._dnTimer = 15.0;
      fighter.pluginData._dnCd = 0;
    },
    onUpdateAI(fighter, all, dt) {
      if (!fighter.skills.has('deathNote') || fighter.dead || fighter.stun > 0 || fighter.absoluteStunTimer > 0) return false;
      const d = fighter.pluginData;
      if ((d._dnCd || 0) > 0) {
        d._dnCd = Math.max(0, d._dnCd - dt);
        return false;
      }
      const enemies = all.filter(o => o !== fighter && !o.dead && !Registry.isFriendly(fighter, o));
      if (!enemies.length) return false;
      d._dnTimer = (d._dnTimer === undefined ? 15.0 : d._dnTimer) - dt;
      fighter.state = 'IDLE';
      fighter.commitMode = 'HOLD';
      if (d._dnTimer <= 0) {
        d._dnTimer = 15.0;
        const tgt = enemies[Math.floor(Math.random() * enemies.length)];
        for (const p of Object.values(tgt.parts)) p.hp = 0;
        tgt.pixelHp = 0;
        tgt.hp = 0;
        tgt.lastAttackerId = fighter.id;
        spawnRing(tgt.chest.x, tgt.chest.y, '#ef4444', 140, 10);
        spawnPopup(tgt.head.x, tgt.head.y - 36, '📓 BỊ GHI TÊN — TỬ VONG!', '#fca5a5', 19);
        playSFX('ko');
        checkDeathOrAnime(tgt, true);
      }
      return true;
    },
    onHit(atk, def, dmg, info) {
      if (!def || !def.skills || !def.skills.has('deathNote') || dmg <= 0 || (info && info.isDot)) return;
      if ((def.pluginData._dnCd || 0) <= 0) {
        def.pluginData._dnCd = 10.0;
        def.pluginData._dnTimer = 15.0;
        spawnPopup(def.head.x, def.head.y - 26, 'NGẮT SỔ (CD 10s)!', '#cbd5e1', 12);
      }
    },
    onDrawFighter(ctx, f) {
      if (!f.skills.has('deathNote') || f.dead || (f.pluginData._dnCd || 0) > 0) return;
      const t = clamp(f.pluginData._dnTimer ?? 15, 0, 15);
      const bx = f.rHand.x + f.facing * 8, by = f.rHand.y - 6;
      ctx.save();
      ctx.fillStyle = '#09090b';
      ctx.strokeStyle = '#cbd5e1';
      ctx.lineWidth = 1.6;
      ctx.fillRect(bx - 9, by - 11, 18, 22);
      ctx.strokeRect(bx - 9, by - 11, 18, 22);
      ctx.font = '900 10px monospace';
      ctx.fillStyle = '#ef4444';
      ctx.textAlign = 'center';
      ctx.fillText(Math.ceil(t) + 's', f.head.x, f.head.y - f.head.r - 12);
      ctx.restore();
    },
    getHUDTags(fighter) {
      return fighter.skills.has('deathNote') ? ' 📓' : '';
    },
  });
})();
