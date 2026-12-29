'use strict';

// ================================================================
// SKILL: BÚP BÊ NGUYỀN RỦA (Vĩnh viễn: ×2 Dame nhận, /2 Chạy/Đánh/Dame; Chết -> Thành đồng đội; Thần miễn)
// ================================================================
(() => {
  const pendingDolls = [];
  let dollSeq = 1;
  const GOD_SKILLS = ['godForm', 'trueGod', 'evilGod', 'bloodGod', 'portalGod', 'destroyGod'];

  Registry.registerModule({
    id: 'cursedDollModule',
    isFriendly(a, b) {
      if (!a || !b) return false;
      const ao = a.pluginData && a.pluginData._dollOwner;
      const bo = b.pluginData && b.pluginData._dollOwner;
      if (ao && (ao === b || ao === bo)) return true;
      if (bo && bo === a) return true;
      return false;
    },
    onCalcStat(fighter, key, val) {
      if (fighter.pluginData._cursedBy && ['speed', 'attackSpeed', 'damage'].includes(key)) {
        return val * 0.5;
      }
      return val;
    },
    onIncomingDamage(atk, def, ctx) {
      if (ctx.phase === 'scale' && def && def.pluginData._cursedBy) {
        ctx.dmg *= 2;
      }
      return false;
    },
    onUpdatePassive(fighter) {
      const d = fighter.pluginData;
      if (d._cursedBy && isGodLike(fighter)) {
        d._cursedBy = null;
        return;
      }
      if (fighter.dead && d._cursedBy && !d._dollSpawned && !fighter.voidDead
        && !fighter.godWaiting && !fighter.trueGodWaiting && !fighter.evilWaiting
        && !fighter.bloodGodWaiting && !fighter.portalGodWaiting && !Registry.isWaitingRevive(fighter)) {
        d._dollSpawned = true;
        pendingDolls.push({ victim: fighter, owner: d._cursedBy });
      }
    },
    onUpdateWorld() {
      if (winnerText !== '' && (koTimer <= 0 || !fighters.some(f => !f.dead && pendingDolls.some(job => !Registry.isFriendly(job.owner, f))))) {
        pendingDolls.length = 0;
        return;
      }
      while (pendingDolls.length) {
        const job = pendingDolls.shift();
        const v = job.victim, owner = job.owner;
        if (!v || !v.cfg) continue;
        const hasHostileAfter = fighters.some(f => !f.dead && !Registry.isFriendly(owner, f));
        if ((koTimer > 0 || winnerText !== '') && !hasHostileAfter) continue;

        const cloneCfg = JSON.parse(JSON.stringify(v.cfg));
        cloneCfg.name = 'Rối ' + v.name;
        cloneCfg.skills = (cloneCfg.skills || []).filter(id => id !== 'cursedDoll' && id !== 'apostle' && !GOD_SKILLS.includes(id));
        const spawnX = clamp(v.hip.x, WALL_L + 60, WALL_R - 60);
        const spawnY = isGravityRoom ? H * 0.48 : Math.min(FLOOR - 75, getSurf(spawnX, v.hip.y) - 75);
        const doll = new Fighter(1000 + dollSeq++, cloneCfg, spawnX, spawnY, v.facing || 1);
        if (v.weaponId && v.weaponId !== 'none') doll.weaponId = v.weaponId;
        doll.pluginData._dollOwner = owner;
        doll.pluginData._isCursedDoll = true;
        fighters.push(doll);
        if (koTimer > 0 || winnerText !== '') {
          const hasEnemy = fighters.some(f => !f.dead && f !== doll && !Registry.isFriendly(doll, f));
          if (hasEnemy) { koTimer = 0; winnerText = ''; }
        }
        spawnRing(spawnX, spawnY, '#a855f7', 130, 8);
        spawnPopup(spawnX, spawnY - 36, `🪄 RỐI ${v.name.toUpperCase()} THAM CHIẾN!`, '#e879f9', 16);
        playSFX('demon');
      }
    },
    onDrawFighter(ctx, f) {
      if (f.voidDead) return;
      if (f.pluginData._cursedBy && !f.dead) {
        const dx = f.chest.x - f.facing * 20 * f.scale, dy = f.chest.y - 16 * f.scale;
        ctx.save();
        ctx.strokeStyle = 'rgba(239,68,68,.75)';
        ctx.lineWidth = 1.6;
        ctx.beginPath(); ctx.moveTo(f.chest.x, f.chest.y); ctx.lineTo(dx, dy); ctx.stroke();
        ctx.fillStyle = '#a855f7'; ctx.strokeStyle = '#fef08a'; ctx.lineWidth = 1.4;
        ctx.beginPath(); ctx.arc(dx, dy - 7, 5, 0, 6.283); ctx.fill(); ctx.stroke();
        ctx.fillRect(dx - 4, dy - 2, 8, 10);
        ctx.strokeRect(dx - 4, dy - 2, 8, 10);
        ctx.restore();
      }
      if (f.pluginData._isCursedDoll && !f.dead) {
        ctx.save();
        ctx.strokeStyle = 'rgba(192,132,252,.7)';
        ctx.setLineDash([5, 5]);
        ctx.lineWidth = 2;
        ctx.beginPath(); ctx.arc(f.chest.x, f.chest.y + 8 * f.scale, 38 * f.scale, 0, 6.283); ctx.stroke();
        ctx.setLineDash([]);
        ctx.restore();
      }
    },
  });

  Registry.registerSkill({
    id: 'cursedDoll',
    name: 'Búp Bê Nguyền Rủa',
    cat: 'advanced',
    mp: 26,
    cd: 16.0,
    getPowerScore(cfg) {
      return cfg.skills.includes('cursedDoll') ? 54 : 0;
    },
    onStartMatch() {
      pendingDolls.length = 0;
    },
    onUpdatePassive(fighter, all) {
      if (!fighter.skills.has('cursedDoll') || fighter.dead || fighter.stun > 0 || fighter.absoluteStunTimer > 0) return;
      if (fighter.isSkillReady('cursedDoll') && Math.random() < 0.025) {
        const ens = all.filter(o => o !== fighter && !o.dead && !Registry.isFriendly(fighter, o) && !isGodLike(o) && !o.pluginData._cursedBy && !o.pluginData._isCursedDoll);
        if (!ens.length) return;
        const tgt = ens[Math.floor(Math.random() * ens.length)];
        if (dist(fighter.hip.x, fighter.hip.y, tgt.hip.x, tgt.hip.y) < 520) {
          fighter.useSkillCost('cursedDoll');
          tgt.pluginData._cursedBy = fighter;
          spawnRing(tgt.chest.x, tgt.chest.y, '#9333ea', 95, 7);
          spawnPopup(tgt.head.x, tgt.head.y - 32, '🪆 BỊ NGUYỀN RỦA (×2 NHẬN DAME)!', '#c084fc', 15);
          playSFX('darkOrb');
        }
      }
    },
  });
})();
