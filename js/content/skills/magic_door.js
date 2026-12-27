'use strict';

// ================================================================
// SKILL: CỬA THẦN KỲ (Ai bước qua cũng dịch chuyển ngẫu nhiên cả lên nóc)
// ================================================================
(() => {
  const doors = [];

  Registry.registerSkill({
    id: 'magicDoor',
    name: 'Cửa Thần Kỳ (Dịch Chuyển)',
    cat: 'basic',
    mp: 18,
    cd: 14.0,
    getPowerScore(cfg) {
      return cfg.skills.includes('magicDoor') ? 22 : 0;
    },
    onStartMatch() {
      doors.length = 0;
    },
    onUpdatePassive(fighter, all, dt) {
      fighter.pluginData._doorCd = Math.max(0, (fighter.pluginData._doorCd || 0) - dt);
      if (!fighter.skills.has('magicDoor') || fighter.dead || fighter.stun > 0 || fighter.absoluteStunTimer > 0) return;
      if (fighter.isSkillReady('magicDoor') && Math.random() < 0.025) {
        fighter.useSkillCost('magicDoor');
        const dx = clamp(fighter.hip.x + fighter.facing * 65, WALL_L + 50, WALL_R - 50);
        const sy = getSurf(dx, fighter.hip.y);
        const dy = sy <= FLOOR + 10 ? sy : clamp(fighter.hip.y + 42, CEIL + 95, FLOOR);
        const ds = Math.max(1.0, fighter.scale);
        doors.push({ x: dx, y: dy, w: Math.round(62 * ds), h: Math.round(126 * ds), life: 9.0, openAnim: 0 });
        playSFX('portal');
        spawnPopup(dx, dy - Math.round(126 * ds) - 10, '🚪 CỬA THẦN KỲ!', '#f472b6', 15);
      }
    },
    onUpdateWorld(dt) {
      for (let i = doors.length - 1; i >= 0; i--) {
        const dr = doors[i];
        dr.life -= dt;
        dr.openAnim = Math.max(0, dr.openAnim - dt * 2.5);
        for (const f of fighters) {
          if (f.dead || f.ridingDragon || f.inCocoon || f.inIronMaiden || (f.pluginData._doorCd || 0) > 0) continue;
          if (Math.abs(f.hip.x - dr.x) < dr.w * 0.55 && f.hip.y >= dr.y - dr.h && f.hip.y <= dr.y + 12) {
            f.pluginData._doorCd = 1.6;
            dr.openAnim = 1.0;
            const tx = rand(WALL_L + 55, WALL_R - 55);
            const ty = Math.random() < 0.38 ? CEIL + 58 : rand(CEIL + 70, FLOOR - 65);
            spawnRing(dr.x, dr.y - 38, '#f472b6', 65, 5);
            f.shiftPosition(tx - f.hip.x, ty - f.hip.y);
            spawnRing(tx, ty, '#f472b6', 75, 5);
            playSFX('portal');
            spawnPopup(tx, ty - 28, 'QUA CỬA!', '#f472b6', 13);
          }
        }
        if (dr.life <= 0) doors.splice(i, 1);
      }
    },
    onDrawWorld(ctx) {
      for (const dr of doors) {
        ctx.save();
        ctx.translate(dr.x, dr.y);
        const hw = dr.w / 2, h = dr.h;
        ctx.fillStyle = '#be185d'; ctx.strokeStyle = '#fbcfe8'; ctx.lineWidth = 3;
        ctx.fillRect(-hw, -h, dr.w, h); ctx.strokeRect(-hw, -h, dr.w, h);

        const openScale = 1 - dr.openAnim * 0.65;
        ctx.fillStyle = '#090d16';
        ctx.fillRect(-hw + 5, -h + 5, dr.w - 10, h - 7);
        ctx.save();
        ctx.translate(-hw + 5, 0);
        ctx.scale(openScale, 1);
        ctx.fillStyle = '#ec4899';
        ctx.fillRect(0, -h + 5, dr.w - 10, h - 7);
        ctx.strokeStyle = '#f9a8d4'; ctx.lineWidth = 1.6;
        ctx.strokeRect(5, -h + 12, dr.w - 20, h * 0.36);
        ctx.strokeRect(5, -h * 0.46, dr.w - 20, h * 0.36);
        ctx.fillStyle = '#fde047';
        ctx.beginPath(); ctx.arc(dr.w - 17, -h * 0.48, 4, 0, 6.283); ctx.fill();
        ctx.restore();
        ctx.restore();
      }
    },
  });
})();