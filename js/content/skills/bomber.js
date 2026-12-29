'use strict';

(() => {
  function boomSelf(f) {
    const d = f.pluginData;
    if (d._bombed) return;
    d._bombed = true;
    explodeAt(f.chest.x, f.chest.y, f, 165, Math.max(48, f.stat('damage') * 3.8), 24, '#f97316', true);
    spawnPopup(f.head.x, f.head.y - 34, '💣 BÙM CẢM TỬ!!', '#fde047', 20);
    if (!f.dead) {
      for (const p of Object.values(f.parts)) p.hp = 0;
      f.hp = 0;
      f.lastAttackerId = -1;
      checkDeathOrAnime(f, true);
    }
  }

  Registry.registerSkill({
    id: 'bomber',
    name: 'Cảm Tử Quân (Thùng Thuốc Nổ)',
    cat: 'basic',
    group: 'tech',
    mp: 0,
    cd: 999,
    passive: true,
    getPowerScore(cfg) { return cfg.skills.includes('bomber') ? 650 : 0; },
    onInitFighter(f) { f.pluginData._bombed = false; },
    onCalcStat(f, key, val) {
      return key === 'speed' ? val * 1.42 : val;
    },
    onUpdatePassive(f, all) {
      if (!f.skills.has('bomber') || f.dead || f.pluginData._bombed || koTimer > 0 || winnerText !== '') return;
      if (f.burnTimer > 0) { boomSelf(f); return; }
      if (Math.random() < 0.35) spawnParts(f.chest.x, f.chest.y - 26 * f.scale, '#fde047', 1, 2.5, 10, 2.4);
      const near = all.find(o => o !== f && !o.dead && !Registry.isFriendly(f, o) && dist(f.hip.x, f.hip.y, o.hip.x, o.hip.y) < 62 * Math.max(f.scale, o.scale));
      if (near) boomSelf(f);
    },
    onDeath(victim) {
      if (victim.skills.has('bomber') && !victim.pluginData._bombed) {
        boomSelf(victim);
      }
      return false;
    },
    onDrawFighter(ctx, f) {
      if (!f.skills.has('bomber') || f.dead || f.voidDead || f.pluginData._bombed) return;
      const s = f.scale, fl = f.facing;
      const mx = (f.hip.x + f.chest.x) * 0.5, my = (f.hip.y + f.chest.y) * 0.5;
      const ang = Math.atan2(f.chest.y - f.hip.y, f.chest.x - f.hip.x) + Math.PI / 2;

      ctx.save();
      ctx.translate(mx, my);
      ctx.rotate(ang);
      // Thùng thuốc nổ đeo sau lưng (lệch ngược hướng mặt fl -> KHÔNG che mặt!)
      const bx = -fl * 13 * s, by = -4 * s;
      // Quai đeo vai
      ctx.strokeStyle = '#78350f'; ctx.lineWidth = 2.4 * s;
      ctx.beginPath();
      ctx.moveTo(bx + fl * 6 * s, by - 8 * s);
      ctx.lineTo(fl * 4 * s, -12 * s);
      ctx.moveTo(bx + fl * 6 * s, by + 6 * s);
      ctx.lineTo(fl * 4 * s, 8 * s);
      ctx.stroke();
      // Thân thùng gỗ đỏ viền vàng
      ctx.fillStyle = '#b91c1c'; ctx.strokeStyle = '#fde047'; ctx.lineWidth = 1.6 * s;
      ctx.beginPath(); ctx.roundRect(bx - 9 * s, by - 11 * s, 18 * s, 22 * s, 4 * s); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(bx - 9 * s, by - 4 * s, 18 * s, 2.8 * s);
      ctx.fillRect(bx - 9 * s, by + 3 * s, 18 * s, 2.8 * s);
      // Ngòi lửa lách tách trên đỉnh thùng
      ctx.strokeStyle = '#f59e0b'; ctx.lineWidth = 1.8 * s;
      ctx.beginPath(); ctx.moveTo(bx, by - 11 * s); ctx.lineTo(bx - fl * 4 * s, by - 18 * s); ctx.stroke();
      ctx.fillStyle = Math.floor(simTime * 16) % 2 ? '#fef08a' : '#ef4444';
      ctx.beginPath(); ctx.arc(bx - fl * 4 * s, by - 19 * s, 3.4 * s, 0, 6.283); ctx.fill();
      ctx.restore();
    },
    getHUDTags(f) { return f.skills.has('bomber') ? ' 💣' : ''; },
  });
})();