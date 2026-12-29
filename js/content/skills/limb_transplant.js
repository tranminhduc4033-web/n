'use strict';

(() => {
  const LIMBS = ['lArm', 'rArm', 'lLeg', 'rLeg'];

  function graftLimb(self, pk) {
    self.parts[pk].broken = false;
    self.parts[pk].hp = Math.round(self.parts[pk].max * 0.65);
    self.parts[pk].paralyze = 0;
    self.parts[pk].dmgPen = 0;
    self.parts[pk].atkSpdPen = 0;
    self.parts[pk].spdPen = 0;
    self.hp = Math.max(1, Math.round(self.totalHp()));
    spawnRing(self.partAnchor(pk).x, self.partAnchor(pk).y, '#4ade80', 72, 5);
    spawnPopup(self.head.x, self.head.y - 30, `🩹 GHÉP ${PART_LABELS[pk].toUpperCase()}!`, '#86efac', 15);
    playSFX('eat');
  }

  Registry.registerSkill({
    id: 'limbTransplant',
    name: 'Ghép Chi',
    cat: 'basic',
    mp: 0,
    cd: 999,
    passive: true,
    getPowerScore(cfg) { return cfg.skills.includes('limbTransplant') ? 28 : 0; },
    onUpdatePassive(fighter, all) {
      if (!fighter.skills.has('limbTransplant') || fighter.dead) return;
      const broken = LIMBS.find(pk => fighter.parts[pk].broken);
      if (!broken) return;
      for (const o of all) {
        if (o === fighter || !o.dead || o.corpseEaten || o.voidDead || o.godWaiting || o.trueGodWaiting || o.evilWaiting || o.bloodGodWaiting || o.portalGodWaiting || Registry.isWaitingRevive(o)) continue;
        if (!o.eatenParts[broken] && dist(fighter.hip.x, fighter.hip.y, o.hip.x, o.hip.y) < 75 * fighter.scale) {
          o.eatenParts[broken] = true;
          graftLimb(fighter, broken);
          break;
        }
      }
    },
    onHit(atk, tgt, dmg, info) {
      if (!atk || !atk.skills || !atk.skills.has('limbTransplant') || !tgt || tgt.dead || info.isDot || !info.isMeleeBody) return;
      const broken = LIMBS.find(pk => atk.parts[pk].broken);
      if (broken && tgt.pixelTimer <= 0 && !tgt.parts[broken].broken && !isGodLike(tgt) && Math.random() < 0.45) {
        tgt.parts[broken].hp = 0;
        tgt.parts[broken].broken = true;
        tgt.hp = Math.max(0, Math.round(tgt.totalHp()));
        if (atk.matchStats) atk.matchStats.limbsBroken++;
        spawnPopup(tgt.head.x, tgt.head.y - 26, `BỊ GIẬT ${PART_LABELS[broken].toUpperCase()}!`, '#ef4444', 14);
        graftLimb(atk, broken);
        checkDeathOrAnime(tgt);
      }
    },
    getHUDTags(f) {
      return f.skills.has('limbTransplant') ? ' 🩹' : '';
    },
  });
})();