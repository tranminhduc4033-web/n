'use strict';

// ==========================================================
// AI.JS - NÃO BỘ AI, ACTIVE RAGDOLL, VẬT LÝ VÀ CẬP NHẬT THẾ GIỚI (v13)
// ==========================================================

Fighter.prototype.pickTarget = function(all) {
  const remember = target => {
    this._cachedTarget = target || null;
    if (target && Number.isFinite(target.id)) this.targetId = target.id;
    return target || null;
  };
  const alive = all.filter(f => f !== this && !f.dead && !Registry.isFriendly(this, f));
  const allEnemyPets = [
    ...dragons.filter(d => !d.dead && d.owner !== this && !Registry.isFriendly(this, d.owner)).map(dr => ({
      id: -999 - dr.id, hip: { x: dr.x, y: dr.y, ox: dr.x, oy: dr.y }, chest: { x: dr.x, y: dr.y - 16 },
      head: { x: dr.headX, y: dr.headY, r: 22 }, scale: 1.8, dead: false, isDragonProxy: true, dragonRef: dr,
      hasCloak: () => false, isInvisible: () => false, state: 'IDLE', stun: 0, weaponId: 'none',
      armor: Object.fromEntries(PART_KEYS.map(k => [k, { id: 'none', dur: 0 }])),
      totalMaxHp: () => dr.maxHp, hp: dr.hp,
    })),
    ...Registry.getActivePets().filter(p => p.owner !== this && !Registry.isFriendly(this, p.owner)).map(p => ({
      id: -2999 - p.id, hip: { x: p.x, y: p.y, ox: p.x, oy: p.y }, chest: { x: p.x, y: p.y - 14 },
      head: { x: p.headX, y: p.headY, r: 18 }, scale: p.scale || 1.4, dead: false, isDragonProxy: true, dragonRef: p,
      hasCloak: () => false, isInvisible: () => false, state: 'IDLE', stun: 0, weaponId: 'none',
      armor: Object.fromEntries(PART_KEYS.map(k => [k, { id: 'none', dur: 0 }])),
      totalMaxHp: () => p.maxHp, hp: p.hp,
    })),
  ];
  if (!alive.length && !allEnemyPets.length) return remember(null);
  if (!alive.length && allEnemyPets.length) return remember(allEnemyPets[0]);

  if (allEnemyPets.length) {
    const nearPet = [...allEnemyPets].sort((a, b) => dist(this.hip.x, this.hip.y, a.hip.x, a.hip.y) - dist(this.hip.x, this.hip.y, b.hip.x, b.hip.y))[0];
    const nearF = [...alive].sort((a, b) => dist(this.hip.x, this.hip.y, a.hip.x, a.hip.y) - dist(this.hip.x, this.hip.y, b.hip.x, b.hip.y))[0];
    if (dist(this.hip.x, this.hip.y, nearPet.hip.x, nearPet.hip.y) < Math.min(130, dist(this.hip.x, this.hip.y, nearF.hip.x, nearF.hip.y) * 0.55)) {
      return remember(nearPet);
    }
  }

  if (this.werewolfActive) {
    const bleeding = alive.filter(f => f.bleedTimer > 0);
    if (bleeding.length) {
      bleeding.sort((a, b) => dist(this.hip.x, this.hip.y, a.hip.x, a.hip.y) - dist(this.hip.x, this.hip.y, b.hip.x, b.hip.y));
      return remember(bleeding[0]);
    }
  }
  if (this.personality === 'sly' && alive.length > 1) {
    const sorted = [...alive].sort((a, b) => (a.hp / Math.max(1, a.totalMaxHp())) - (b.hp / Math.max(1, b.totalMaxHp())));
    return remember(sorted[0]);
  }
  if (alive.length === 1) return remember(alive[0]);
  let cur = alive.find(f => f.id === this.targetId);
  if (!cur || this.targetSwitchTimer <= 0) {
    this.targetSwitchTimer = rand(2.4, 5.2);
    const ws = alive.map(f => (1 + Math.max(0, (500 - dist(this.hip.x, this.hip.y, f.hip.x, f.hip.y)) / 420) + (f.id === this.lastAttackerId ? 1.4 : 0)) * rand(0.55, 1.55));
    let r = Math.random() * ws.reduce((a, b) => a + b, 0);
    for (let i = 0; i < alive.length; i++) { r -= ws[i]; if (r <= 0) { cur = alive[i]; break; } }
    cur = cur || alive[0]; this.targetId = cur.id;
  }
  return remember(cur);
};

Fighter.prototype.isAttackActive = function() {
  if (this.state !== 'ATTACK' || this.stun > 0 || this.absoluteStunTimer > 0 || this.dead || this.freezeTimer > 0 || this.netTimer > 0 || this.vineTimer > 0 || this.trappedBy || this.inCocoon || this.inIronMaiden || this.webSnaredTimer > 0 || this.pinnedWallTimer > 0) return false;
  const t = 1 - this.stateTimer / this.attackDur;
  return ['dropKick', 'obeseCrush', 'dkClaw', 'wolfClaw', 'bloodSpear', 'divinePierce', 'shoulderRam', 'sumoPush'].includes(this.attackType)
    ? (t > 0.10 && t < 0.90) : (t > 0.16 && t < 0.74);
};

Fighter.prototype.getWeaponTip = function() {
  if (this.bloodGodActive && this.bloodSpearActive && this.canUse('rArm')) {
    const dx = this.rHand.x - this.rElbow.x, dy = this.rHand.y - this.rElbow.y, l = Math.hypot(dx, dy) || 1;
    const reach = 158 * this.scale;
    return { x: this.rHand.x + (dx / l) * reach, y: this.rHand.y + (dy / l) * reach, baseX: this.rHand.x, baseY: this.rHand.y };
  }
  const w = this.getWeapon();
  if (w.type !== 'melee' || w.id === 'none' || !this.canUse('rArm')) return null;
  const dx = this.rHand.x - this.rElbow.x, dy = this.rHand.y - this.rElbow.y, l = Math.hypot(dx, dy) || 1;
  const reach = w.range * this.scale;
  return { x: this.rHand.x + (dx / l) * reach, y: this.rHand.y + (dy / l) * reach, baseX: this.rHand.x, baseY: this.rHand.y };
};

Fighter.prototype.getAttackInfo = function() {
  const bd = this.stat('damage');
  if (this.attackType === 'bloodSpear' && this.bloodGodActive) {
    const wt = this.getWeaponTip();
    return { mid: { x: wt.baseX, y: wt.baseY }, tip: { x: wt.x, y: wt.y }, dmg: bd * 3.6, kb: 24, heavy: true, kind: 'bloodSpear', ignoreArmor: true, bloodSkill: true };
  }
  const w = this.getWeapon(), wepM = this.weaponUpgraded ? 3 : 1;
  const gB = this.giantLimbTimer > 0 ? 2.0 : 1;
  const hand = this.canUse('rArm') ? this.rHand : this.lHand, elbow = this.canUse('rArm') ? this.rElbow : this.lElbow;
  const foot = this.canUse('rLeg') ? this.rFoot : this.lFoot, knee = this.canUse('rLeg') ? this.rKnee : this.lKnee;

  if (this.attackType === 'divinePierce') {
    const wt = this.getWeaponTip() || { baseX: elbow.x, baseY: elbow.y, x: hand.x, y: hand.y };
    return { mid: { x: wt.baseX, y: wt.baseY }, tip: { x: wt.x, y: wt.y }, dmg: bd * 2.5, kb: 16, heavy: true, kind: 'divinePierce', ignoreArmor: true };
  }
  if (this.attackType === 'sumoPush') return { mid: elbow, tip: hand, dmg: bd * 1.15 * gB, kb: 22 * gB, heavy: true, kind: 'sumoPush' };
  if (this.attackType === 'shoulderRam') return { mid: this.hip, tip: this.chest, dmg: bd * 1.55 * gB, kb: 24 * gB, heavy: true, kind: 'shoulderRam' };
  if (this.attackType === 'wolfClaw') return { mid: elbow, tip: hand, dmg: bd * 1.25, kb: 10.5, heavy: false, kind: 'wolfClaw', bleed: true };
  if (this.attackType === 'dkClaw') return { mid: elbow, tip: hand, dmg: bd * 1.85, kb: 22, heavy: true, kind: 'dkClaw' };
  if (this.attackType === 'chargedPunch') return { mid: elbow, tip: hand, dmg: bd * 4.4, kb: 30, heavy: true, kind: 'chargedPunch', ignoreArmor: true };
  if (this.attackType === 'headbutt') return { mid: this.chest, tip: this.head, dmg: bd * 1.1, kb: 10, heavy: true, kind: 'headbutt' };
  if (this.attackType === 'launchUpper') return { mid: elbow, tip: hand, dmg: bd * 1.25, kb: 17, heavy: true, kind: 'launchUpper' };
  if (this.attackType === 'slap') return { mid: elbow, tip: hand, dmg: bd * 0.55 * gB, kb: 12.5 * gB, heavy: false, kind: 'slap' };
  if (this.attackType === 'trip') return { mid: knee, tip: foot, dmg: bd * 0.85 * gB, kb: 11, heavy: false, kind: 'trip' };
  if (this.attackType === 'obeseCrush') return { mid: this.chest, tip: this.hip, dmg: bd * 1.85, kb: 18, heavy: true, kind: 'slam' };
  if (this.attackType === 'dropKick') return { mid: knee, tip: foot, dmg: bd * 1.35 * gB, kb: 18 * gB, heavy: true, kind: 'kick' };
  if (this.attackType === 'kick' || this.attackType === 'spinKick') {
    return { mid: knee, tip: foot, dmg: bd * (this.attackType === 'spinKick' ? 1.18 : 0.95) * gB, kb: 13.5 * gB, heavy: this.attackType === 'spinKick', kind: 'kick' };
  }
  if (w.type === 'melee' && w.id !== 'none' && this.canUse('rArm')) {
    const wt = this.getWeaponTip();
    return {
      mid: { x: wt.baseX, y: wt.baseY }, tip: { x: wt.x, y: wt.y },
      dmg: bd * w.dmg * wepM * gB, kb: 10.5 * w.kb * gB,
      heavy: ['longSword', 'pan', 'spear', 'scythe', 'holySword', 'hammer', 'divineSpear', 'vikingAxe', 'thorHammer', 'butcherCleaver', 'destroyScythe'].includes(w.id),
      kind: w.id === 'pan' ? 'pan' : (w.id === 'slipper' ? 'slipper' : (w.id === 'scythe' ? 'scythe' : (w.id === 'spear' ? 'spear' : (w.id === 'hammer' ? 'hammer' : (w.id === 'chainsaw' ? 'chainsaw' : (w.id === 'stunBaton' ? 'stunBaton' : (w.id === 'divineSpear' ? 'divineSpear' : 'weapon'))))))),
      ignoreArmor: !!(w.holy || w.trueCut),
    };
  }
  return { mid: elbow, tip: hand, dmg: bd * (this.attackType === 'uppercut' ? 1.18 : 0.85) * gB, kb: (this.attackType === 'uppercut' ? 14 : 9) * gB, heavy: this.attackType === 'uppercut' || this.giantLimbTimer > 0, kind: this.attackType, unarmed: true };
};

Fighter.prototype.updateBloodGodAI = function(all, dt) {
  this.invulnTimer = this.bloodGodSiphonTimer > 0 ? 0.35 : 0;
  this.stun = 0;

  if (this.bloodGodSiphonTimer > 0) {
    this.bloodGodSiphonTimer -= dt;
    this.bloodSiphonTick -= dt;
    if (this.bloodSiphonTick <= 0) {
      this.bloodSiphonTick = 0.25;
      let gotAny = false;
      for (const o of all) {
        if (o === this || !o.dead || o.voidDead || o.corpseDrained || o.corpseEaten || o.godWaiting || o.trueGodWaiting || o.evilWaiting || o.bloodGodWaiting || o.portalGodWaiting || Registry.isWaitingRevive(o)) continue;
        const drain = Math.max(20, o.totalMaxHp());
        this.blackBlood += drain * 1.5; o.corpseDrained = true; gotAny = true;
        spawnParts(o.chest.x, o.chest.y, '#991b1b', 16, 8, 26, 4);
        spawnPopup(o.head.x, o.head.y - 24, `HÚT CẠN +${Math.round(drain * 1.5)}`, '#fca5a5', 14);
      }
      for (const o of all) {
        if (o === this || o.dead || Registry.isFriendly(this, o) || this.bloodSiphonedFighters.has(o.id)) continue;
        this.bloodSiphonedFighters.add(o.id);
        const limbs = ['lArm', 'rArm', 'lLeg', 'rLeg'].filter(k => o.parts[k].hp > 0);
        const vitals = ['torso', 'head'].filter(k => o.parts[k].hp > 0);
        const pickPool = [...limbs.sort(() => Math.random() - 0.5), ...vitals];
        const takeCount = Math.min(pickPool.length, Math.random() < 0.5 ? 1 : 2);
        let drained = 0;
        for (let k = 0; k < takeCount; k++) {
          const pk = pickPool[k], amt = Math.max(0, o.parts[pk].hp);
          o.parts[pk].hp = 0; o.parts[pk].broken = true; drained += amt;
          const anc = o.partAnchor(pk);
          spawnParts(anc.x, anc.y, '#dc2626', 12, 7, 22, 4);
          spawnPopup(anc.x, anc.y - 18, `RÚT ${PART_LABELS[pk].toUpperCase()}!`, '#ef4444', 13);
        }
        if (o.pixelTimer > 0) { o.pixelHp = Math.max(0, o.pixelHp - drained); o.hp = Math.max(0, Math.round(o.pixelHp)); }
        else o.hp = Math.max(0, Math.round(o.totalHp()));
        this.blackBlood += drained * 1.5; gotAny = true; o.hurtFlash = 1; checkDeathOrAnime(o);
      }
      for (const dr of dragons) {
        if (!dr.dead && dr.owner !== this && !Registry.isFriendly(this, dr.owner) && !this.bloodSiphonedDragons.has(dr.id)) {
          this.bloodSiphonedDragons.add(dr.id);
          const drain = dr.maxHp * 0.15;
          this.blackBlood += drain * 1.5;
          dr.takeDamage(drain, this, dr.x, dr.y, false); gotAny = true;
          spawnPopup(dr.headX, dr.headY - 26, 'HÚT 15% RỒNG!', '#ef4444', 15);
        }
      }
      for (const pt of Registry.getActivePets()) {
        if (!pt.dead && pt.owner !== this && !this.bloodSiphonedDragons.has('pet' + pt.id) && typeof pt.takeDamage === 'function') {
          this.bloodSiphonedDragons.add('pet' + pt.id);
          const drain = pt.maxHp * 0.15;
          this.blackBlood += drain * 1.5;
          pt.takeDamage(drain, this, pt.x, pt.y, false); gotAny = true;
          spawnPopup(pt.headX, pt.headY - 26, `HÚT 15% ${(pt.name || 'THÚ').toUpperCase()}!`, '#ef4444', 15);
        }
      }
      if (gotAny) { playSFX('blood'); shake = Math.max(shake, 10); }
    }
    if (this.bloodGodSiphonTimer <= 0) {
      this.bloodGodLocked = true;
      this.bloodGodBuffActive = true;
      this.maxBlackBlood = Math.max(1, this.blackBlood);
      this.state = 'RUN';
      spawnRing(this.hip.x, this.hip.y, '#991b1b', 240, 12);
      spawnPopup(this.head.x, this.head.y - 36, 'HUYẾT THẦN ×1.5 CHỈ SỐ!', '#fca5a5', 18);
    }
    return;
  }

  this.healHp(30 * dt, false);
  this.bloodSkillCd -= dt;
  this.bloodNeedleCd = Math.max(0, this.bloodNeedleCd - dt);

  // v13: Bay lên trời tụ máu → Đại Huyết Châm (Kiểu 1) / Huyết Vũ Châm (Kiểu 2)
  if (this.bloodNeedleChargeTimer > 0) {
    this.bloodNeedleChargeTimer -= dt;
    pullW(this.hip, clamp(this.hip.x, WALL_L + 120, WALL_R - 120), CEIL + 145, 0.18, 0.25);
    if (this.bloodNeedleChargeTimer <= 0) {
      const tgt = (this.bloodNeedleTarget && !this.bloodNeedleTarget.dead) ? this.bloodNeedleTarget : this.pickTarget(all);
      if (this.bloodNeedleMode === 2 && this.blackBlood >= 500) {
        this.blackBlood -= 500;
        for (let k = 0; k < 25; k++) {
          const a = (k / 25) * Math.PI * 2 + rand(-0.08, 0.08);
          const sp = rand(15, 21);
          bloodRainNeedles.push({
            x: this.chest.x + Math.cos(a) * 26, y: this.chest.y + Math.sin(a) * 26,
            vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, owner: this, life: 2.2, portalBounce: 0,
          });
        }
        playSFX('slashCrit');
        spawnRing(this.chest.x, this.chest.y, '#ef4444', 150, 8);
        spawnPopup(this.head.x, this.head.y - 36, 'HUYẾT VŨ CHÂM (25)!', '#f87171', 19);
      } else {
        let drainedTotal = 0;
    for (const o of all) {
      if (o === this || o.corpseEaten || o.voidDead || (o.dead && o.corpseDrained)) continue;
      if (o.dead && (o.godWaiting || o.trueGodWaiting || o.evilWaiting || o.bloodGodWaiting || o.portalGodWaiting || Registry.isWaitingRevive(o))) continue;
      const amt = o.dead ? Math.max(25, o.totalMaxHp() * 0.25) : Math.max(1, o.hp * 0.25);
      if (!o.dead) {
        const maxTot = Math.max(1, o.totalMaxHp());
        if (o.pixelTimer > 0) { o.pixelHp = Math.max(1, o.pixelHp - amt); o.hp = Math.max(1, Math.round(o.pixelHp)); }
        else { for (const p of Object.values(o.parts)) p.hp = Math.max(0.2, p.hp - amt * (p.max / maxTot)); o.hp = Math.max(1, Math.round(o.totalHp())); }
        o.hurtFlash = 0.8;
        if (o !== this && this.matchStats) this.matchStats.dmgDealt += amt;
        if (o !== this && o.matchStats) o.matchStats.dmgTaken += amt;
      }
      drainedTotal += amt;
      if (o.dead) o.corpseDrained = true;
      spawnParts(o.chest.x, o.chest.y, '#dc2626', 8, 6, 18, 3.5);
    }
    for (const dr of dragons) {
      if (!dr.dead) {
        const amt = Math.max(1, dr.hp * 0.25);
        dr.hp = Math.max(1, dr.hp - amt); dr.hurtFlash = 0.8;
        drainedTotal += amt;
        if (dr.owner !== this && this.matchStats) this.matchStats.dmgDealt += amt;
        spawnParts(dr.x, dr.y, '#dc2626', 10, 7, 18, 4);
      }
    }
    for (const pt of Registry.getActivePets()) {
      if (!pt.dead) {
        const amt = Math.max(1, pt.hp * 0.25);
        pt.hp = Math.max(1, pt.hp - amt); pt.hurtFlash = 0.8;
        drainedTotal += amt;
        if (pt.owner !== this && this.matchStats) this.matchStats.dmgDealt += amt;
        spawnParts(pt.x, pt.y, '#dc2626', 10, 7, 18, 4);
      }
    }
        this.blackBlood += drainedTotal;
        const dmgMult = 1 + (drainedTotal / 100) * 0.5;
        const tx = tgt ? tgt.chest.x : (this.hip.x + this.facing * 260);
        const ty = tgt ? tgt.chest.y : this.chest.y;
        const a = Math.atan2(ty - this.chest.y, tx - this.chest.x);
        bloodNeedles.push({
          x: this.chest.x + Math.cos(a) * 32, y: this.chest.y + Math.sin(a) * 32,
          vx: Math.cos(a) * 30, vy: Math.sin(a) * 30, owner: this, life: 2.2,
          pierceAll: true, dmg: Math.max(60, this.stat('damage') * 1.4) * dmgMult, multLabel: dmgMult.toFixed(1),
        });
        playSFX('blood'); shake = Math.max(shake, 18);
        spawnPopup(this.head.x, this.head.y - 38, `ĐẠI HUYẾT CHÂM ×${dmgMult.toFixed(1)}!`, '#ef4444', 20);
      }
    }
    return;
  }

  const opp = this.pickTarget(all);
  if (!opp) { this.state = 'IDLE'; return; }
  this.facing = opp.hip.x >= this.hip.x ? 1 : -1;

  if (this.state === 'RUN' && !isGravityRoom) {
    const dx = opp.hip.x - this.hip.x;
    if (Math.abs(dx) > 130 || this.getWeapon().type !== 'ranged') this.commitMode = 'RUSH';
    else if (Math.abs(dx) < 65) this.commitMode = 'RETREAT';
    if (opp.hip.y < this.hip.y - 100 && this.isGrounded() && this.jumpCooldown <= 0) {
      this.jump(Math.sign(dx) * 8, -14);
    }
  }

  if (this.stateTimer > 0) {
    this.stateTimer -= dt;
    if (this.stateTimer <= 0) this.state = 'RUN';
    return;
  }
  if (this.bloodSkillCd > 0) return;

  const d = dist(this.hip.x, this.hip.y, opp.hip.x, opp.hip.y);
  const avail = Math.max(0, this.hp - 1) + this.blackBlood;
  const choices = [];
  if (d < 520 && avail >= 50) choices.push('bloodFist', 'bloodFoot');
  if (this.bloodNeedleCd <= 0 && this.bloodNeedleChargeTimer <= 0 && Math.random() < 0.48) choices.push('bloodNeedle', 'bloodNeedle');
  if (!this.bloodSpearActive && avail >= 500) choices.push('bloodSpear');
  if (this.bloodSpearActive && d < 235 && avail >= 50) choices.push('bloodSpear', 'bloodSpear');
  if (!choices.length && avail >= 50) choices.push('bloodFist', 'bloodFoot');
  if (choices.length) {
    const pick = choices[Math.floor(Math.random() * choices.length)];
    if (this.castBloodSkill(opp, pick)) this.bloodSkillCd = rand(0.9, 1.45);
  }
};

Fighter.prototype.updateEvilTentacles = function(all, dt) {
  this.evilTentacleCd -= dt;
  this.evilDodgeCd = Math.max(0, this.evilDodgeCd - dt);
  this.evilBlockTimer = Math.max(0, this.evilBlockTimer - dt);
  this.evilThreatTimer = Math.max(0, this.evilThreatTimer - dt);
  this.evilAbyssCd = Math.max(0, this.evilAbyssCd - dt);
  this.evilLiftCd -= dt;
  this.evilLiftTimer = Math.max(0, this.evilLiftTimer - dt);

  if (this.evilAbyssCd <= 0 && this.absoluteStunTimer <= 0 && all.some(o => o !== this && !o.dead && !Registry.isFriendly(this, o))) {
    this.evilAbyssCd = 15.0;
    queueCam({ type: 'evilAbyss', fighter: this, timer: 1.75, maxTimer: 1.75, bitten: false });
    playSFX('demon');
    spawnPopup(this.head.x, this.head.y - 36, 'QUÁI VẬT VỰC THẲM!', '#c084fc', 20);
  }

  for (let i = 0; i < 6; i++) {
    const pt = findWallAnchorPoint(this.chest.x, this.chest.y, i);
    this.evilAnchors[i].x += (pt.x - this.evilAnchors[i].x) * 0.16;
    this.evilAnchors[i].y += (pt.y - this.evilAnchors[i].y) * 0.16;
  }

  for (let i = this.evilGrabs.length - 1; i >= 0; i--) {
    const g = this.evilGrabs[i]; g.timer -= dt; g.phase += dt;
    if (g.isDragon) {
      const dr = g.target; if (dr.dead) { this.evilGrabs.splice(i, 1); continue; }
      dr.tentacleHoldTimer = 0.25;
      if (dr.grabbedEnemy) { dr.grabbedEnemy = null; dr.grabTimer = 0; }
      const slamStage = Math.floor(g.phase / 0.34) % 2;
      const gx = clamp(this.hip.x + g.ox + Math.sin(g.phase * 7) * 55, WALL_L + 100, WALL_R - 100);
      const gy = slamStage === 0 ? CEIL + 145 : FLOOR - 46;
      dr.x += (gx - dr.x) * 0.28; dr.y += (gy - dr.y) * 0.28; dr.vx = 0; dr.vy = 0;
      dr.headX = dr.x + dr.facing * 72; dr.headY = dr.y - 24;
      if (dr.y > FLOOR - 95 && slamStage === 1 && Math.random() < 0.22) {
        dr.takeDamage(this.stat('damage') * 0.85, this, dr.x, dr.y, true);
        addDecal(dr.x, FLOOR - 1, 'crack', 32); spawnRing(dr.x, FLOOR - 6, '#9333ea', 110, 6); shake = Math.max(shake, 14);
      }
      g.whipCd = Math.max(0, (g.whipCd || 0) - dt);
      if (g.whipCd <= 0) {
        g.whipCd = 0.32;
        dr.takeDamage(this.stat('damage') * 0.65, this, dr.x, dr.y, true);
        spawnSparks(dr.x, dr.y, 0, -1, '#e879f9', 6, 7);
      }
      if (g.timer <= 0) {
        const td = dr.x < W / 2 ? 1 : -1; dr.vx = td * 24; dr.vy = -8; dr.tentacleHoldTimer = 0;
        spawnPopup(dr.headX, dr.headY - 26, 'QUĂNG!', '#c084fc', 16); this.evilGrabs.splice(i, 1);
      }
      continue;
    }
    if (g.target.dead) { this.evilGrabs.splice(i, 1); continue; }
    const slamStage = Math.floor(g.phase / 0.28) % 3;
    const gx = clamp(this.hip.x + g.ox + Math.sin(g.phase * 10) * 45, WALL_L + 36, WALL_R - 36);
    const gy = slamStage === 0 ? FLOOR - 210 : (slamStage === 1 ? FLOOR - 24 : CEIL + 54);
    pullW(g.target.hip, gx, gy, 0.34, 0.17);
    pullW(g.target.chest, gx + Math.sin(g.phase * 14) * 18, gy - 20, 0.24, 0.18);
    if (!isGodLike(g.target)) g.target.stun = Math.max(g.target.stun, 0.25);
    if (Math.abs(g.target.hip.y - FLOOR) < 42 && slamStage === 1 && Math.random() < 0.24) {
      dealDamage(this, g.target, this.stat('damage') * 0.45, gx, FLOOR - 10, 0, -4, false, 'hit', 'ĐẬP!', 'torso', false);
      addDecal(gx, FLOOR - 1, 'crack', 20); spawnRing(gx, FLOOR - 2, '#9333ea', 54, 4); shake = Math.max(shake, 8);
    }
    g.whipCd = Math.max(0, (g.whipCd || 0) - dt);
    if (g.whipCd <= 0) {
      g.whipCd = 0.32;
      dealDamage(this, g.target, this.stat('damage') * 0.65, g.target.chest.x, g.target.chest.y, rand(-6, 6), -4, false, 'hit', 'QUẬT!', 'torso', false);
      spawnSparks(g.target.chest.x, g.target.chest.y, 0, -1, '#e879f9', 6, 7);
    }
    if (g.timer <= 0) {
      const td = g.target.hip.x < W / 2 ? 1 : -1;
      for (const n of g.target.nodes) addV(n, td * 21, -7);
      this.evilGrabs.splice(i, 1);
    }
  }

  if (this.evilTentacleCd <= 0 && this.evilGrabs.length < 2) {
    const candPets = Registry.getActivePets().filter(pt => !pt.dead && pt.owner !== this && !Registry.isFriendly(this, pt.owner) && !this.evilGrabs.some(g => g.target === pt) && dist(this.hip.x, this.hip.y, pt.x, pt.y) < 420);
    const candDragons = dragons.filter(dr => !dr.dead && dr.owner !== this && !Registry.isFriendly(this, dr.owner) && !this.evilGrabs.some(g => g.target === dr) && dist(this.hip.x, this.hip.y, dr.x, dr.y) < 440);
    const candFighters = all.filter(o => o !== this && !o.dead && !Registry.isFriendly(this, o) && !this.evilGrabs.some(g => g.target === o) && dist(this.hip.x, this.hip.y, o.hip.x, o.hip.y) < 430);
    if (candDragons.length && (Math.random() < 0.55 || !candFighters.length)) {
      const dr = candDragons[0]; this.evilTentacleCd = 2.6;
      this.evilGrabs.push({ target: dr, isDragon: true, timer: rand(1.35, 1.85), phase: 0, ox: rand(-130, 130), whipCd: 0.25 });
      spawnPopup(dr.headX, dr.headY - 28, 'XÚC TU TÓM RỒNG!', '#c084fc', 16);
    } else if (candPets.length && (Math.random() < 0.5 || !candFighters.length)) {
      const pt = candPets[0]; this.evilTentacleCd = 2.5;
      this.evilGrabs.push({ target: pt, isDragon: true, timer: rand(1.35, 1.85), phase: 0, ox: rand(-130, 130), whipCd: 0.25 });
      spawnPopup(pt.headX, pt.headY - 28, 'XÚC TU TÓM!', '#c084fc', 15);
    } else if (candFighters.length) {
      this.evilTentacleCd = 2.2;
      const pickCount = Math.min(candFighters.length, 2 - this.evilGrabs.length, Math.random() < 0.5 ? 2 : 1);
      for (let k = 0; k < pickCount; k++) {
        const t = candFighters[k];
        this.evilGrabs.push({ target: t, isDragon: false, timer: rand(1.2, 1.75), phase: 0, ox: rand(-150, 150), whipCd: 0.22 });
        spawnPopup(t.head.x, t.head.y - 24, 'XÚC TU TÓM!', '#c084fc', 14);
      }
    }
  }

  const incomingProj = projectiles.find(p => p.owner !== this && dist(p.x, p.y, this.chest.x, this.chest.y) < 230)
    || dragonBreaths.find(b => b.owner !== this && dist(b.x, b.y, this.chest.x, this.chest.y) < 220);
  const attackingEnemy = all.find(o => o !== this && !o.dead && !Registry.isFriendly(this, o) && o.state === 'ATTACK' && dist(o.hip.x, o.hip.y, this.hip.x, this.hip.y) < 230);
  const attackingDragon = dragons.find(dr => !dr.dead && dr.owner !== this && (dr.grabTimer > 0 || dr.biteAnim > 0 || dr.breathTimer > 0) && dist(dr.x, dr.y, this.chest.x, this.chest.y) < 290);
  if (incomingProj || attackingEnemy || attackingDragon) {
    const tx = incomingProj ? incomingProj.x : (attackingDragon ? attackingDragon.headX : attackingEnemy.hip.x);
    const ty = incomingProj ? incomingProj.y : (attackingDragon ? attackingDragon.headY : attackingEnemy.chest.y);
    const dx = tx - this.chest.x, dy = ty - this.chest.y, d = Math.hypot(dx, dy) || 1;
    this.evilBlockPos.x = this.chest.x + (dx / d) * Math.min(72 * this.scale, d * 0.65);
    this.evilBlockPos.y = this.chest.y + (dy / d) * Math.min(72 * this.scale, d * 0.65);
    this.evilBlockTimer = 0.35;
    if (this.evilDodgeCd <= 0 && this.stun <= 0) {
      this.evilDodgeCd = 1.9; const dd = this.chest.x >= tx ? 1 : -1;
      for (const n of this.nodes) addV(n, dd * 9.5, -8.5);
      spawnSparks(this.evilAnchors[0].x, this.evilAnchors[0].y, dd, -0.4, '#c084fc', 8, 7);
      this.pushAfterimage(0.32);
    }
  }
  if (this.evilGrabs.length === 0 && !attackingEnemy && !attackingDragon && this.evilLiftCd <= 0 && this.stun <= 0) {
    this.evilLiftCd = rand(2.8, 4.8); this.evilLiftTimer = rand(1.1, 1.8);
    this.evilLiftTargetY = clamp(rand(CEIL + 130, FLOOR - 150), CEIL + 120, FLOOR - 130);
  }
  if (this.evilLiftTimer > 0 && this.stun <= 0) {
    const pf = (this.evilLiftTargetY - this.hip.y) * 0.04;
    for (const n of this.nodes) addV(n, 0, clamp(pf - 0.52, -1.6, 0.4));
  }
};

Fighter.prototype.updatePortalGod = function(all, dt) {
  this.portalReverseCd = Math.max(0, this.portalReverseCd - dt);
  this.portalActiveTimer = Math.max(0, this.portalActiveTimer - dt);
  this.portalSeverCd = Math.max(0, this.portalSeverCd - dt);
  this.portalShieldAngle += dt * 4.5;

  // v13: Đoạt Giới Môn (20s CD — cắt 2 bộ phận về 0)
  if (this.portalSeverCd <= 0 && this.absoluteStunTimer <= 0 && all.some(o => o !== this && !o.dead && !Registry.isFriendly(this, o))) {
    this.portalSeverCd = 20.0;
    const ens = all.filter(o => o !== this && !o.dead && !Registry.isFriendly(this, o));
    const cuts = [];
    for (let k = 0; k < 2; k++) {
      const tgt = ens.length === 1 ? ens[0] : ens[Math.floor(Math.random() * ens.length)];
      const already = cuts.filter(c => c.target === tgt).map(c => c.part);
      const pool = PART_KEYS.filter(pk => !already.includes(pk) && tgt.parts[pk].hp > 0);
      const part = pool.length ? pool[Math.floor(Math.random() * pool.length)] : PART_KEYS[Math.floor(Math.random() * PART_KEYS.length)];
      cuts.push({ target: tgt, part });
    }
    queueCam({ type: 'portalSever', fighter: this, cuts, timer: 1.85, maxTimer: 1.85, cutDone: false });
    playSFX('portal');
    spawnPopup(this.head.x, this.head.y - 36, 'ĐOẠT GIỚI MÔN!', '#7dd3fc', 21);
  }

  const enemies = all.filter(o => o !== this && !o.dead && !Registry.isFriendly(this, o));
  const pickAnyEnemy = () => enemies.length ? enemies[Math.floor(Math.random() * enemies.length)] : null;
  const spawnPair = (px, py, payload) => {
    const tgt = pickAnyEnemy();
    if (!tgt) return;
    const side = Math.random() < 0.5 ? -1 : 1;
    const ox = clamp(tgt.chest.x + side * rand(75, 130), WALL_L + 50, WALL_R - 50);
    const oy = clamp(tgt.chest.y + rand(-60, 20), CEIL + 70, FLOOR - 70);
    portals.push({ x: px, y: py, life: 0.72, maxLife: 0.72, kind: 'in', r: 34, owner: this });
    portals.push({ x: ox, y: oy, life: 0.85, maxLife: 0.85, kind: 'out', r: 38, owner: this, target: tgt, payload, fired: false, delay: 0.16 });
    playSFX('portal');
  };

  const absorbR = 96 * this.scale;
  for (let i = projectiles.length - 1; i >= 0; i--) {
    const pr = projectiles[i];
    if (pr.owner === this || (pr.portalBounce || 0) >= 2) continue;
    if (dist(pr.x, pr.y, this.chest.x, this.chest.y) < absorbR + pr.r) {
      const clone = { ...pr, owner: this, portalBounce: (pr.portalBounce || 0) + 1, life: 2.8, trail: [] };
      projectiles.splice(i, 1);
      spawnPair(clone.x, clone.y, { type: 'proj', data: clone });
    }
  }
  for (let i = dragonBreaths.length - 1; i >= 0; i--) {
    const br = dragonBreaths[i];
    if (br.owner === this || (br.portalBounce || 0) >= 2) continue;
    if (dist(br.x, br.y, this.chest.x, this.chest.y) < absorbR) {
      const clone = { ...br, owner: this, portalBounce: (br.portalBounce || 0) + 1, life: 0.9, hitSet: new Set() };
      dragonBreaths.splice(i, 1);
      spawnPair(clone.x, clone.y, { type: 'breath', data: clone });
    }
  }
  for (let i = droppedWeapons.length - 1; i >= 0; i--) {
    const dw = droppedWeapons[i];
    if (dw.grounded || (dw.portalBounce || 0) >= 2) continue;
    if (dist(dw.x, dw.y, this.chest.x, this.chest.y) < absorbR) {
      const clone = { ...dw, portalBounce: (dw.portalBounce || 0) + 1 };
      droppedWeapons.splice(i, 1);
      spawnPair(clone.x, clone.y, { type: 'weapon', data: clone });
    }
  }
  for (let i = nets.length - 1; i >= 0; i--) {
    const nt = nets[i]; if (nt.owner === this || (nt.portalBounce || 0) >= 2) continue;
    if (dist(nt.x, nt.y, this.chest.x, this.chest.y) < absorbR + 20) {
      const clone = { ...nt, owner: this, portalBounce: (nt.portalBounce || 0) + 1, life: 2.2 };
      nets.splice(i, 1); spawnPair(clone.x, clone.y, { type: 'net', data: clone });
    }
  }
  if (nukeBomb && nukeBomb.delay <= 0 && !nukeBomb.portalRedirected && dist(nukeBomb.x, nukeBomb.y, this.chest.x, this.chest.y) < absorbR + 55) {
    const tgt = pickAnyEnemy();
    if (tgt) {
      portals.push({ x: nukeBomb.x, y: nukeBomb.y, life: 0.85, maxLife: 0.85, kind: 'in', r: 52, owner: this });
      nukeBomb.x = clamp(tgt.hip.x, WALL_L + 60, WALL_R - 60);
      nukeBomb.y = Math.max(CEIL + 24, tgt.hip.y - 120);
      nukeBomb.portalRedirected = true;
      portals.push({ x: nukeBomb.x, y: nukeBomb.y, life: 0.9, maxLife: 0.9, kind: 'out', r: 56, owner: this });
      playSFX('portal');
      spawnPopup(this.head.x, this.head.y - 32, 'NUỐT HẠT NHÂN!', '#38bdf8', 18);
    }
  }
  for (let i = bloodFists.length - 1; i >= 0; i--) {
    const bf = bloodFists[i]; if (bf.owner === this || (bf.portalBounce || 0) >= 2) continue;
    if (dist(bf.x, bf.y, this.chest.x, this.chest.y) < absorbR + bf.r * 0.5) {
      const clone = { ...bf, owner: this, portalBounce: (bf.portalBounce || 0) + 1, hitSet: new Set(), life: 1.1 };
      bloodFists.splice(i, 1); spawnPair(clone.x, clone.y, { type: 'bloodFist', data: clone });
    }
  }
  for (let i = bloodFeet.length - 1; i >= 0; i--) {
    const bft = bloodFeet[i]; if (bft.owner === this || bft.stomped || (bft.portalBounce || 0) >= 2) continue;
    if (dist(bft.x, bft.y, this.chest.x, this.chest.y) < absorbR + 45) {
      const clone = { ...bft, owner: this, portalBounce: (bft.portalBounce || 0) + 1, life: 1.1 };
      bloodFeet.splice(i, 1); spawnPair(clone.x, clone.y, { type: 'bloodFoot', data: clone });
    }
  }
  // v13: Hút được Huyết Vũ Châm (Kiểu 2) — KHÔNG hút Đại Huyết Châm (Kiểu 1)
  for (let i = bloodRainNeedles.length - 1; i >= 0; i--) {
    const brn = bloodRainNeedles[i]; if (brn.owner === this || (brn.portalBounce || 0) >= 2) continue;
    if (dist(brn.x, brn.y, this.chest.x, this.chest.y) < absorbR + 18) {
      const clone = { ...brn, owner: this, portalBounce: (brn.portalBounce || 0) + 1, life: 2.0 };
      bloodRainNeedles.splice(i, 1); spawnPair(clone.x, clone.y, { type: 'bloodRain', data: clone });
    }
  }
};

Fighter.prototype.tryTriggerDragonCall = function() {
  if (this.dragonCalled || this.dead) return;
  const isFire = this.skills.has('dragonFire'), isIce = this.skills.has('dragonIce');
  if (!isFire && !isIce) return;
  this.dragonCalled = true;
  const elem = isFire ? 'fire' : 'ice', skyDir = this.hip.x < W / 2 ? -1 : 1;
  playSFX('whistle');
  spawnPopup(this.head.x, this.head.y - 34, elem === 'fire' ? 'HÚ CÒI — RỒNG LỬA!' : 'HÚ CÒI — RỒNG BĂNG!', elem === 'fire' ? '#fb923c' : '#7dd3fc', 17);
  queueCam({ type: 'dragonCall', fighter: this, elem, skyDir, timer: 2.35, maxTimer: 2.35, spawned: false });
};
 
Fighter.prototype.trySmartAIActions = function(opp, all, d, absDx, dy, grounded, nw) {
  if (!opp || this.dead || this.stun > 0 || this.absoluteStunTimer > 0) return false;
  if (this.personality !== 'reckless' && this.state === 'RUN' && this.defenseReactionCd <= 0) {
    const threat = projectiles.find(p => p.owner !== this && dist(p.x, p.y, this.chest.x, this.chest.y) < 175 && Math.hypot(p.vx, p.vy) > 6 && ((this.chest.x - p.x) * p.vx + (this.chest.y - p.y) * p.vy) > 0);
    if (threat) {
      const dodgeProb = (this.personality === 'timid' || this.style === 'drunken' || this.style === 'ninjutsu') ? 0.34 : (this.personality === 'cautious' ? 0.24 : 0.14);
      if (Math.random() < (this.stat('dodgeRate') / 100) * dodgeProb + (this.style === 'drunken' ? 0.08 : 0)) {
        if (this.getWeapon().blockBonus && this.posture > 25 && Math.random() < 0.5) {
          this.state = 'BLOCK'; this.stateTimer = 0.35; this.guardActiveTime = 0; this.defenseReactionCd = 0.65; return true;
        }
        this.state = 'DODGE'; this.stateTimer = 0.26;
        this.defenseReactionCd = 0.65;
        this.dodgeDir = threat.vx >= 0 ? 1 : -1;
        for (const n of this.nodes) addV(n, this.dodgeDir * 8.5, grounded ? -6.5 : -2.5);
        return true;
      }
    }
  }
  if (grounded && !isGodLike(this) && this.jumpCooldown <= 0) {
    const bad = hazards.find(h => (h.kind === 'firePuddle' || h.kind === 'banana') && Math.sign(h.x - this.hip.x) === this.facing && Math.abs(h.x - this.hip.x) < 95);
    if (bad && Math.random() < 0.32) {
      this.jump(this.facing * 7.5, -11.5);
      return true;
    }
  }
  if ((this.style === 'ninjutsu' || this.style === 'capoeira') && grounded && this.jumpCooldown <= 0 && d > 130 && d < 280 && Math.random() < 0.03) {
    this.jump(this.facing * 9.5, -12.5);
    return true;
  }
  if (this.wetTimer > 0 && this.defenseReactionCd <= 0 && opp.state === 'ATTACK' && d < 165 * this.scale && this.posture > 30 && this.personality !== 'reckless' && Math.random() < 0.22) {
    this.state = 'BLOCK'; this.stateTimer = 0.38; this.guardActiveTime = 0; this.defenseReactionCd = 0.65; return true;
  }
  return false;
};

Fighter.prototype.updateAI = function(all, dt) {

  // 1. Timer giáp bom hẹn giờ
  if (!this.dead && koTimer <= 0 && !winnerText) {
    for (const pk of PART_KEYS) {
      const ar = this.armor[pk];
      if (ar.id === 'timeBombArmor' && ar.dur > 0 && ar.assembled) {
        ar.timer -= dt;
        if (ar.timer <= 0) detonateArmorPiece(this, pk);
      }
    }
  }

  const clearStatusOnRevive = () => {
    this.stun = 0; this.absoluteStunTimer = 0; this.freezeTimer = 0; this.netTimer = 0; this.vineTimer = 0;
    this.trappedBy = null; this.beingTkBy = null; this.sleepTimer = 0; this.cryTimer = 0;
    this.confuseTimer = 0; this.shockTimer = 0; this.burnTimer = 0; this.bleedTimer = 0;
    this.chargeTimer = 0; this.wallBreakStep = 0; this.webSnaredTimer = 0; this.spiderCeilMode = false;
    this.eatTarget = null; this.pinnedWallTimer = 0; this.sleepPenaltyTimer = 0;
    this.auraFearTimer = 0; this.auraDebuffTimer = 0;
    this.defyDashTarget = null; this.defyDashTimer = 0;
    this.divineBowAimTimer = 0; this.divineBowAimTarget = null;
    if (this.inCocoon) { this.inCocoon.life = 0; this.inCocoon = null; }
    this.state = 'RUN'; this.stateTimer = 0; this.cooldown = 0.2;
    this.defenseReactionCd = 0; this.vaultCd = 0; this.slideCd = 0;
    this.landSquatTimer = 0; this.getupTimer = 0; this._wasStunned = false;
    if (koTimer > 0) {
      const othersAlive = all.some(o => o !== this && !o.dead && !Registry.isFriendly(this, o)) || dragons.some(d => !d.dead && d.owner !== this && !Registry.isFriendly(this, d.owner)) || Registry.getActivePets().some(p => !p.dead && p.owner !== this && !Registry.isFriendly(this, p.owner));
      if (othersAlive) { koTimer = 0; winnerText = ''; }
      else { winnerText = `${this.name.toUpperCase()} THẮNG!`; winnerColor = this.color; }
    }
  };
  
if ((koTimer <= 0 && !winnerText) || this.dead) {
    Registry.runUpdatePassive(this, all, dt);
  }
 
  // 2. Xử lý chết & chờ hồi sinh 3s
  if (this.dead) {
    this.releaseAllLinks();
    if (this.voidDead) return;
    if (this.godWaiting) {
      this.godWaitTimer -= dt;
      if (this.godWaitTimer <= 0) {
        this.godWaiting = false; this.godUsed = true; this.dead = false;
        this.godActive = true; this.godCycleTimer = 0; this.godInvulnPhase = true; this.invulnTimer = 2.0;
        this.godStrikeCd = 0.5; this.godRainCd = 0.9; this.godWaveCd = 2.5;
        this.healAllPartsFull(); clearStatusOnRevive();
        queueCam({ type: 'god', fighter: this, timer: 2.0, maxTimer: 2.0 });
        flashAlpha = 0.82; shake = 26; playSFX('divine');
        spawnRing(this.hip.x, this.hip.y, '#fef08a', 320, 14);
        spawnPopup(this.head.x, this.head.y - 36, 'THẦN NHẬP XÁC (15s)!', '#fef08a', 21);
      }
    }
    if (this.trueGodWaiting) {
      this.trueGodWaitTimer -= dt;
      if (this.trueGodWaitTimer <= 0) {
        this.trueGodWaiting = false; this.trueGodUsed = true; this.dead = false;
        this.trueGodActive = true; this.trueGodCycleTimer = 0; this.trueGodInvulnPhase = true; this.invulnTimer = 3.0;
        this.trueGodJudgmentCd = 10.0; this.trueGodRainCd = 1.4; this.trueGodStrikeCd = 0.9;
        this.healAllPartsFull(); this.scale = this.calcScale(); this.updateBoneLens();
        clearStatusOnRevive();
        queueCam({ type: 'trueGod', fighter: this, timer: 2.0, maxTimer: 2.0 });
        flashAlpha = 0.9; shake = 28; playSFX('divine');
        spawnRing(this.hip.x, this.hip.y, '#fef08a', 360, 16);
        spawnPopup(this.head.x, this.head.y - 38, 'CHÂN THẦN GIÁNG LÂM!', '#fef08a', 23);
      }
    }
    if (this.evilWaiting) {
      this.evilWaitTimer -= dt;
      if (this.evilWaitTimer <= 0) {
        this.evilWaiting = false; this.evilUsed = true; this.dead = false;
        this.evilActive = true; this.evilTentacleCd = 0.8;
        this.evilAnchors = Array.from({ length: 6 }, (_, i) => findWallAnchorPoint(this.chest.x, this.chest.y, i));
        this.healAllPartsFull(); clearStatusOnRevive();
        queueCam({ type: 'evilGod', fighter: this, timer: 2.0, maxTimer: 2.0 });
        flashAlpha = 0.55; shake = 24; playSFX('demon');
        spawnRing(this.hip.x, this.hip.y, '#9333ea', 320, 14);
        spawnPopup(this.head.x, this.head.y - 36, 'ÁC THẦN GIÁNG LÂM!', '#c084fc', 21);
      }
    }
    if (this.bloodGodWaiting) {
      this.bloodGodWaitTimer -= dt;
      if (this.bloodGodWaitTimer <= 0) {
        this.bloodGodWaiting = false; this.bloodGodUsed = true; this.dead = false;
        this.bloodGodActive = true; this.bloodGodSiphonTimer = 10.0; this.bloodGodLocked = false; this.bloodGodBuffActive = false;
        this.blackBlood = 0; this.maxBlackBlood = 0; this.bloodSpearActive = false;
        this.bloodSiphonedFighters.clear(); this.bloodSiphonedDragons.clear();
        this.bloodSiphonTick = 0.05; this.bloodSkillCd = 0.8; this.invulnTimer = 10.2;
        this.pixelTimer = 0; this.eatenParts = {}; this.corpseEaten = false; this.corpseDrained = false;
        for (const p of Object.values(this.parts)) { p.broken = false; p.paralyze = 0; p.shrunk = false; p.hp = Math.max(0.2, p.max * 0.01); }
        this.hp = Math.max(1, Math.round(this.totalHp())); this.displayHp = this.hp;
        this.scale = this.calcScale(); this.updateBoneLens();
        clearStatusOnRevive();
        queueCam({ type: 'bloodGod', fighter: this, timer: 1.9, maxTimer: 1.9 });
        flashAlpha = 0.55; shake = 24; playSFX('blood');
        spawnRing(this.hip.x, this.hip.y, '#991b1b', 300, 14);
        spawnPopup(this.head.x, this.head.y - 36, 'HUYẾT THẦN TÁI SINH!', '#ef4444', 22);
      }
    }
    if (this.portalGodWaiting) {
      this.portalGodWaitTimer -= dt;
      if (this.portalGodWaitTimer <= 0) {
        this.portalGodWaiting = false; this.portalGodUsed = true; this.dead = false;
        this.portalGodActive = true; this.portalReverseCd = 0; this.portalActiveTimer = 0;
        this.healAllPartsFull(); this.scale = this.calcScale(); this.updateBoneLens();
        clearStatusOnRevive();
        queueCam({ type: 'portalGod', fighter: this, timer: 1.9, maxTimer: 1.9 });
        flashAlpha = 0.55; shake = 24; playSFX('portal');
        spawnRing(this.hip.x, this.hip.y, '#38bdf8', 310, 14);
        spawnPopup(this.head.x, this.head.y - 36, 'HƯ KHÔNG THẦN GIÁNG LÂM!', '#7dd3fc', 21);
      }
    }
    return;
  }

  // 3. Gom các timer chung
  this.hurtFlash = Math.max(0, this.hurtFlash - dt * 4);
  this.defyCd = Math.max(0, this.defyCd - dt);
  this.defyParryTimer = Math.max(0, this.defyParryTimer - dt);
  this.defenseReactionCd = Math.max(0, (this.defenseReactionCd || 0) - dt);
  this.vaultCd = Math.max(0, (this.vaultCd || 0) - dt);
  this.slideCd = Math.max(0, (this.slideCd || 0) - dt);
  this.landSquatTimer = Math.max(0, (this.landSquatTimer || 0) - dt);
  this.getupTimer = Math.max(0, (this.getupTimer || 0) - dt);
  if (this.stun > 0) this._wasStunned = true;
  else if (this._wasStunned) {
    this._wasStunned = false;
    this.getupTimer = 0.38;
    if (this.isGrounded()) for (const n of this.nodes) addV(n, -this.facing * 1.5, -3.2);
  }
  this.absoluteStunTimer = Math.max(0, this.absoluteStunTimer - dt);
  if (this.absoluteStunTimer > 0) { this.stun = Math.max(this.stun, 0.2); return; }
  this.wetTimer = Math.max(0, this.wetTimer - dt);
  if (Registry.runUpdateAI(this, all, dt)) return;

  // v13: Nghịch Thiên lao thẳng vào kẻ địch (kể cả đang bay) → 100% crit, tích 5 lần → Điểm Yếu
  // v13: Nghịch Thiên lao thẳng vào kẻ địch → Phản công 100% crit, tích 5 lần → Điểm Yếu
  if (this.defyDashTimer > 0 && (!this.defyDashTarget || this.defyDashTarget.dead)) {
    this.defyDashTimer = 0;
    this.defyDashTarget = null;
  }
  if (this.defyDashTimer > 0 && this.defyDashTarget && !this.defyDashTarget.dead) {
    this.defyDashTimer -= dt;
    const dtgt = this.defyDashTarget;
    this.facing = dtgt.hip.x >= this.hip.x ? 1 : -1;
    this.pushAfterimage(0.45);
    const dxD = dtgt.hip.x - this.hip.x, dyD = dtgt.chest.y - this.chest.y;
    const dD = Math.hypot(dxD, dyD) || 1;
    if (dD > 46 * this.scale) {
      const step = this.defyDashTimer > 0 ? Math.min(dD, 64) : (dD - 40 * this.scale);
      this.shiftPosition((dxD / dD) * step, (dyD / dD) * step);
      if (this.defyDashTimer > 0) return;
    }
    
    // Đã áp sát mục tiêu:
    this.defyDashTimer = 0;
    const dashTarget = this.defyDashTarget;
    this.defyDashTarget = null;

    if (this.weakPointReady) {
      this.defyStacks = 0;
    } else {
      this.defyStacks++;
      if (this.defyStacks >= 5) {
        this.defyStacks = 0; 
        this.weakPointReady = true;
        spawnPopup(this.head.x, this.head.y - 34, 'ĐIỂM YẾU SẴN SÀNG!', '#fde047', 16);
      }
    }

    // [FIX]: LẬP TỨC TUNG ĐÒN ĐÁNH PHẢN CÔNG
    if (dashTarget && !dashTarget.dead) {
      this.cooldown = 0;
      this.startAttack(this.pickStyleAttack());
    }
  }

  this.blockFlash = Math.max(0, this.blockFlash - dt * 4);
  this.invulnTimer = Math.max(0, this.invulnTimer - dt);
  this.facingFlipCd = Math.max(0, this.facingFlipCd - dt);
  this.stunBatonImmune = Math.max(0, this.stunBatonImmune - dt);
  this.phase += dt * 9.5 * Math.min(3.5, this.stat('speed'));
  const postureRegen = this.personality === 'cautious' ? 28 : 16;
  this.mp = Math.min(this.baseStats.mp, this.mp + this.stat('mpRegen') * dt);
  if (this.state !== 'BLOCK') this.posture = Math.min(100, this.posture + postureRegen * dt);
  this.cooldown = Math.max(0, this.cooldown - dt);
  this.jumpCooldown = Math.max(0, this.jumpCooldown - dt);
  this.weaponCd = Math.max(0, this.weaponCd - dt);
  this.throwCd = Math.max(0, this.throwCd - dt);
  this.wallSplatCd = Math.max(0, this.wallSplatCd - dt);
  this.techRollCd = Math.max(0, this.techRollCd - dt);
  this.aiEvasiveCd = Math.max(0, this.aiEvasiveCd - dt);
  this.hazardCd = Math.max(0, this.hazardCd - dt);
  this.lavaCd = Math.max(0, this.lavaCd - dt);
  this.excaliburCd = Math.max(0, this.excaliburCd - dt);
  this.ironMaidenCd = Math.max(0, this.ironMaidenCd - dt);
  this.divineSpearCd = Math.max(0, this.divineSpearCd - dt);
  if (this.divineShieldRegen > 0) {
    this.divineShieldRegen -= dt;
    if (this.divineShieldRegen <= 0 && this.weaponId === 'divineShield') {
      this.divineShieldActive = true;
      spawnRing(this.chest.x, this.chest.y, '#fde047', 65, 5);
      spawnPopup(this.head.x, this.head.y - 24, 'HỒI THÁNH THUẪN!', '#fde047', 13);
    }
  }
  this.sleepPenaltyTimer = Math.max(0, this.sleepPenaltyTimer - dt);
  this.auraFearTimer = Math.max(0, this.auraFearTimer - dt);
  this.auraSelfDebuffTimer = Math.max(0, this.auraSelfDebuffTimer - dt);
  this.auraBrokenTimer = Math.max(0, this.auraBrokenTimer - dt);
  this.auraDebuffTimer = Math.max(0, this.auraDebuffTimer - dt);
  this.shieldTimer = Math.max(0, this.shieldTimer - dt);
  this.tiltTimer = Math.max(0, this.tiltTimer - dt);
  this.spitBlindTimer = Math.max(0, this.spitBlindTimer - dt);
  this.shockTimer = Math.max(0, this.shockTimer - dt);
  this.giantLimbTimer = Math.max(0, this.giantLimbTimer - dt);
  this.confuseTimer = Math.max(0, this.confuseTimer - dt);
  this.slipTimer = Math.max(0, this.slipTimer - dt);
  this.timeSinceHit += dt;
  this.shadowTimer = Math.max(0, this.shadowTimer - dt);
  this.shadowSlashTimer = Math.max(0, this.shadowSlashTimer - dt);
  this.arrogantPauseCd = Math.max(0, this.arrogantPauseCd - dt);
  if (this.animeActive) this.animeElapsed += dt;
  for (const k in this.skillCooldowns) this.skillCooldowns[k] = Math.max(0, this.skillCooldowns[k] - dt);

  // 4. Miễn nhiễm đồng nhất cho Thần (KHÔNG xóa absoluteStunTimer!)
  if (isGodLike(this)) {
    this.stun = 0; this.freezeTimer = 0; this.pixelTimer = 0; this.shrinkTimer = 0;
    this.netTimer = 0; this.vineTimer = 0; this.trappedBy = null;
    this.burnTimer = 0; this.bleedTimer = 0; this.shockTimer = 0;
    this.confuseTimer = 0; this.cryTimer = 0; this.sleepTimer = 0;
    this.tiltTimer = 0; this.spitBlindTimer = 0; this.webSnaredTimer = 0;
    this.pinnedWallTimer = 0; this.auraDebuffTimer = 0; this.auraFearTimer = 0;
    this.auraBrokenTimer = 0; this.sleepPenaltyTimer = 0;
    if (this.inCocoon) { this.inCocoon.life = 0; this.inCocoon = null; }
  }

  // 5. Trinh Nữ Sắt
  if (this.inIronMaiden) {
    if (this.inIronMaiden.life <= 0) this.inIronMaiden = null;
    else return;
  }

  // 6. Ghim tường
  if (this.pinnedWallTimer > 0) {
    this.pinnedWallTimer -= dt;
    return;
  }

  // 7. Hư Không Thần thụ động
  if (this.portalGodActive) this.updatePortalGod(all, dt);

  // 8. Nhện Người trên trần
  this.spiderCeilTimer -= dt;
  if (this.spiderCeilMode && this.stun > 0) {
    this.spiderCeilMode = false;
    for (const n of this.nodes) addV(n, rand(-2, 2), 4.5);
  }

  // 9. Huyết Thần AI
  if (this.bloodGodActive) {
    this.updateBloodGodAI(all, dt);
    return;
  }

  // 10. Kích hoạt tiến hóa / bị động
  if (this.skills.has('isekai') && !this.isekaiUsed && !this.isekaiPending && this.hp <= this.totalMaxHp() * 0.75 && !truck) {
    this.isekaiPending = true; playSFX('horn');
    const dir = this.hip.x > W / 2 ? -1 : 1;
    truck = { x: dir === 1 ? WALL_L - 180 : WALL_R + 180, y: FLOOR - 49, vx: dir * 28, dir, target: this, hitSet: new Set() };
    spawnPopup(this.head.x, this.head.y - 34, 'BÍP BÍP!! 🚚', '#fde047', 20);
  }
  if (this.skills.has('lifeButton') && !this.lifeBtnUsed && this.isBelowRatio(0.20)) {
    this.lifeBtnUsed = true;
    queueCam({ type: 'lifeButton', fighter: this, timer: 2.2, maxTimer: 2.2 });
    playSFX('timestop'); return;
  }
  if (this.skills.has('werewolf') && !this.werewolfUsed && this.isBelowRatio(0.40)) {
    this.werewolfUsed = true; this.werewolfActive = true; this.invulnTimer = 2.0;
    this.stun = 0; this.freezeTimer = 0; this.weaponId = 'none'; this.weaponUpgraded = false;
    this.scale = this.calcScale(); this.updateBoneLens();
    queueCam({ type: 'werewolf', fighter: this, timer: 1.5, maxTimer: 1.5 });
    flashAlpha = 0.45; shake = 18; playSFX('howl');
    spawnRing(this.hip.x, this.hip.y, '#ef4444', 185, 10);
    spawnPopup(this.head.x, this.head.y - 36, 'BIẾN HÌNH NGƯỜI SÓI! 🐺', '#fca5a5', 20);
    return;
  }
  if (this.skills.has('assassin') && !this.assassinBackstabUsed && !this.assassinStealth && this.hp <= this.totalMaxHp() * 0.50) {
    const tgt = all.find(o => o !== this && !o.dead && !Registry.isFriendly(this, o));
    if (tgt) {
      this.assassinBackstabUsed = true; this.invulnTimer = 1.6; this.stun = 0;
      queueCam({ type: 'assassin50', fighter: this, target: tgt, timer: 1.65, maxTimer: 1.65, slashed: false });
      playSFX('timestop'); spawnPopup(this.head.x, this.head.y - 32, 'NHẤT KÍCH ÁM SÁT!', '#c084fc', 18);
      return;
    }
  }
  if (this.skills.has('demonKing') && !this.demonKingUsed && this.isBelowRatio(0.25)) {
    this.demonKingUsed = true; this.demonKingActive = true; this.invulnTimer = 2.5;
    this.healAllPartsFull();
    this.dkPhase = 'hover'; this.dkTimer = 0.6; this.dkWaveCd = 1.6;
    this.scale = this.calcScale(); this.updateBoneLens();
    queueCam({ type: 'demonKing', fighter: this, timer: 1.5, maxTimer: 1.5 });
    flashAlpha = 0.55; shake = 22; playSFX('demon');
    spawnRing(this.hip.x, this.hip.y, '#9333ea', 220, 12);
    spawnPopup(this.head.x, this.head.y - 36, 'QUỶ VƯƠNG — HỒI FULL & ×3!', '#e879f9', 22);
    return;
  }

  // 11. Thần Nhập Xác AI (15s → thoát xác ×2)
  if (this.godActive) {
  this.godCycleTimer += dt;
  if (this.godInvulnPhase && this.godCycleTimer >= 2.0) {
    this.godInvulnPhase = false;
    this.godCycleTimer = 0;
    this.invulnTimer = 0;
    spawnPopup(this.head.x, this.head.y - 28, 'HẾT BẤT TỬ (5s)!', '#cbd5e1', 13);
  } else if (!this.godInvulnPhase && this.godCycleTimer >= 5.0) {
    this.godInvulnPhase = true;
    this.godCycleTimer = 0;
    this.invulnTimer = 2.0;
    spawnRing(this.chest.x, this.chest.y, '#fef08a', 95, 6);
    spawnPopup(this.head.x, this.head.y - 28, 'BẤT TỬ (2s)!', '#fef08a', 14);
  }
  if (this.godInvulnPhase) this.invulnTimer = Math.max(this.invulnTimer, 0.12);

  this.godStrikeCd -= dt; this.godRainCd -= dt; this.godWaveCd -= dt;
  const enemies = all.filter(o => o !== this && !o.dead && !Registry.isFriendly(this, o));
  if (enemies.length) {
    const oppG = this.pickTarget(all);
    if (oppG) {
      this.facing = oppG.hip.x >= this.hip.x ? 1 : -1;
      const dxG = oppG.hip.x - this.hip.x;
      if (Math.abs(dxG) > 220) addV(this.hip, Math.sign(dxG) * 0.45, 0);
      else if (Math.abs(dxG) < 110) addV(this.hip, -Math.sign(dxG) * 0.45, 0);
    }
  }
  if (this.godStrikeCd <= 0 && (enemies.length || dragons.some(d => !d.dead && d.owner !== this))) {
    this.godStrikeCd = 0.85; playSFX('divine'); shake = Math.max(shake, 18); flashAlpha = Math.max(flashAlpha, 0.2);
    for (const en of enemies) {
      lightnings.push({ x: en.hip.x, life: 0.56, owner: this, divine: true });
      addDecal(en.hip.x, FLOOR - 1, 'scorch', 28);
      spawnRing(en.hip.x, FLOOR, '#fef08a', 145, 7);
      spawnParts(en.hip.x, en.chest.y, '#fef08a', 14, 11, 24, 4);
      dealDamage(this, en, this.stat('damage') * 2.1, en.chest.x, en.chest.y, rand(-10, 10), 13, true, 'explode', 'THẦN PHẠT!', 'torso', false);
    }
    for (const dr of dragons) {
      if (!dr.dead && dr.owner !== this && !Registry.isFriendly(this, dr.owner)) { lightnings.push({ x: dr.x, life: 0.56, owner: this, divine: true }); dr.takeDamage(this.stat('damage') * 2.1, this, dr.x, dr.y, true); }
    }
  }
  if (this.godRainCd <= 0 && enemies.length) {
    this.godRainCd = 1.25;
    const kinds = ['sword', 'spear', 'scythe', 'shuriken', 'hammer'];
    for (let k = 0; k < 16; k++) {
      const tgt = enemies[k % enemies.length];
      const rx = k < 9 ? clamp(tgt.hip.x + rand(-150, 150), WALL_L + 40, WALL_R - 40) : rand(WALL_L + 45, WALL_R - 45);
      projectiles.push({ kind: 'godWeapon', sub: kinds[k % kinds.length], x: rx, y: CEIL - rand(10, 210), vx: rand(-2.5, 2.5), vy: rand(14, 22), owner: this, life: 2.4, color: '#fef08a', r: 14, dmg: this.stat('damage') * 1.15, rot: Math.PI / 2 + rand(-0.25, 0.25) });
    }
    spawnPopup(this.head.x, this.head.y - 36, 'VẠN KIẾM GIÁNG THẾ!', '#fde047', 17);
  }
  if (this.godWaveCd <= 0 && enemies.length) {
    this.godWaveCd = 3.2; spawnRing(this.chest.x, this.chest.y, '#fef08a', 460, 10); shake = Math.max(shake, 16);
    for (const en of enemies) {
      const d = Math.sign(en.hip.x - this.hip.x) || 1;
      for (const n of en.nodes) addV(n, d * 15, -7);
      dealDamage(this, en, this.stat('damage') * 0.9, en.chest.x, en.chest.y, d * 9, -4, false, 'laser', 'UY ÁP THẦN!', 'torso', false);
    }
  }
  return;
}

  if (this.animeActive && !this.dead && Math.random() < 1 - Math.exp(-28 * dt)) spawnParts(this.hip.x + rand(-24, 24) * this.scale, this.hip.y + rand(-30, 30) * this.scale, '#fde047', 1, 3.2, 18, 2.8);

  // 11c. v13: Chân Thần (True God) AI
  if (this.trueGodActive) {
    this.trueGodCycleTimer += dt;
    if (this.trueGodCycleTimer >= 3.0) {
      this.trueGodCycleTimer -= 3.0;
      this.trueGodInvulnPhase = !this.trueGodInvulnPhase;
      spawnPopup(this.head.x, this.head.y - 28, this.trueGodInvulnPhase ? 'BẤT TỬ (3s)!' : 'HẾT BẤT TỬ (3s)', this.trueGodInvulnPhase ? '#fef08a' : '#cbd5e1', 13);
    }
    if (this.trueGodInvulnPhase) this.invulnTimer = Math.max(this.invulnTimer, 0.12);
    this.trueGodJudgmentCd -= dt; this.trueGodRainCd -= dt; this.trueGodStrikeCd -= dt;
    const ensT = all.filter(o => o !== this && !o.dead && !Registry.isFriendly(this, o));
    if (ensT.length) {
      const oppT = this.pickTarget(all);
      if (oppT) {
        this.facing = oppT.hip.x >= this.hip.x ? 1 : -1;
        this.trueGodHoverTarget.x = clamp(oppT.hip.x - this.facing * 240, WALL_L + 110, WALL_R - 110);
        this.trueGodHoverTarget.y = CEIL + 135 + Math.sin(simTime * 2.2) * 28;
      }
      if (this.trueGodJudgmentCd <= 0) {
        this.trueGodJudgmentCd = 30.0;
        queueCam({ type: 'judgment', fighter: this, timer: 2.1, maxTimer: 2.1, fallen: false });
        playSFX('divine');
        spawnPopup(this.head.x, this.head.y - 38, 'PHÁN QUYẾT CUỐI CÙNG!', '#fef08a', 22);
      } else if (this.trueGodStrikeCd <= 0) {
      this.trueGodStrikeCd = 1.05; playSFX('divine'); shake = Math.max(shake, 18);
      for (const en of ensT) {
        for (let sIdx = -1; sIdx <= 1; sIdx++) {
          lightnings.push({ x: clamp(en.hip.x + sIdx * 36, WALL_L + 16, WALL_R - 16), life: 0.56, owner: this, divine: true });
        }
        dealDamage(this, en, this.stat('damage') * 1.35, en.chest.x, en.chest.y, rand(-9, 9), 10, true, 'explode', 'THẦN PHẠT ×3!', 'torso', false);
      }
      for (const dr of dragons) {
        if (!dr.dead && dr.owner !== this && !Registry.isFriendly(this, dr.owner)) {
          for (let sIdx = -1; sIdx <= 1; sIdx++) lightnings.push({ x: clamp(dr.x + sIdx * 36, WALL_L + 16, WALL_R - 16), life: 0.56, owner: this, divine: true });
          dr.takeDamage(this.stat('damage') * 1.35, this, dr.x, dr.y, true);
        }
      }
    } else if (this.trueGodRainCd <= 0) {
        this.trueGodRainCd = 1.65;
        const kinds = ['sword', 'spear', 'scythe', 'shuriken', 'hammer'];
        for (let k = 0; k < 15; k++) {
          const tgt = ensT[k % ensT.length];
          projectiles.push({ kind: 'godWeapon', sub: kinds[k % kinds.length], x: rand(WALL_L + 40, WALL_R - 40), y: CEIL - rand(10, 180), vx: rand(-2, 2), vy: rand(12, 16), owner: this, target: tgt, homing: true, life: 3.4, color: '#fef08a', r: 14, dmg: this.stat('damage') * 1.15, rot: Math.PI / 2 });
        }
        spawnPopup(this.head.x, this.head.y - 36, 'VẠN KIẾM QUY TÔNG (15)!', '#fde047', 18);
      }
    }
    return;
  }

  // 12. Bất Khuất
  if (this.unyieldingActive) {
    this.unyieldingTimer -= dt;
    if (this.unyieldingTimer <= 0) {
      this.unyieldingActive = false; this.dead = true; this.stun = 99;
      this.hp = 0; this.parts.torso.hp = 0; this.parts.torso.broken = true;
      this.releaseAllLinks();
      if (Registry.runOnDeath(this)) return;
      const killer = fighters.find(f => f.id === this.lastAttackerId && f !== this);
      if (killer && killer.matchStats) killer.matchStats.kills++;
      if (killer) Registry.runOnKill(killer, this, true);
      spawnPopup(this.head.x, this.head.y - 28, 'GỤC NGÃ!', '#ef4444', 18);
      playSFX('ko'); checkWinner(); return;
    }
  }

  if (this.evilActive) this.updateEvilTentacles(all, dt);

  // 13. Quỷ Vương
  if (this.demonKingActive) {
    this.stun = 0;
    const opp = this.pickTarget(all);
    if (!opp) { this.state = 'IDLE'; return; }
    this.facing = opp.hip.x >= this.hip.x ? 1 : -1;
    this.dkTimer -= dt; this.dkWaveCd -= dt;
    if (this.dkWaveCd <= 0) {
      this.dkWaveCd = 3.1;
      const a = Math.atan2(opp.chest.y - this.chest.y, opp.chest.x - this.chest.x);
      projectiles.push({ kind: 'dkWave', x: this.rHand.x, y: this.rHand.y, vx: Math.cos(a) * 19, vy: Math.sin(a) * 19, owner: this, life: 2.4, color: '#a855f7', r: 46, dmg: this.stat('damage') * 1.45 });
      spawnPopup(this.head.x, this.head.y - 30, 'VẾT NỨT HẮC ÁM!', '#c084fc', 16);
      playSFX('laser');
    }
    if (this.dkPhase === 'hover') {
      if (this.dkTimer <= 0) { this.dkPhase = 'swoop'; this.dkTimer = 0.34; this.startAttack('dkClaw'); }
    } else if (this.dkTimer <= 0 || dist(this.hip.x, this.hip.y, opp.hip.x, opp.hip.y) < 76) {
      this.dkPhase = 'hover'; this.dkTimer = 0.48;
    }
    return;
  }

  // 14. Tạo Lãnh Địa
  this.aliveTime += dt;
  if (this.skills.has('domain') && !this.domainTriggered && this.aliveTime >= 15 && !isInsideDomain()) {
    this.domainTriggered = true;
    queueCam({ type: 'domainIntro', fighter: this, timer: 2.3, maxTimer: 2.3, snapped: false });
    playSFX('timestop');
    return;
  }

  // 15. Người Thực Vật
  if (this.plantRegenTimer > 0) {
    this.plantRegenTimer -= dt; this.plantRegenTick -= dt;
    if (this.plantRegenTick <= 0) { this.plantRegenTick = 0.25; this.healHp(5, false); spawnParts(this.hip.x, this.hip.y, '#4ade80', 2, 3, 14, 2.5); }
  }
  if (this.skills.has('plantMan') && !isInsideDomain() && this.stun <= 0 && !this.ridingDragon) {
    this.plantCd -= dt;
    const oppP = this.pickTarget(all);
    if (this.plantCd <= 0 && oppP && !oppP.dead && !oppP.isDragonProxy && !isGravityRoom) {
      this.plantCd = rand(4.5, 7.0);
      const mv = Math.random();
      if (mv < 0.35 && !isGodLike(oppP)) {
        vines.push({ x: oppP.hip.x, y: FLOOR, target: oppP, life: 2.8, burning: false, burnTimer: 0 });
        oppP.vineTimer = 2.6;
        spawnPopup(oppP.head.x, oppP.head.y - 24, 'DÂY LEO TRÓI!', '#4ade80', 13);
      } else if (mv < 0.7) {
        for (let k = -1; k <= 1; k++) spikes.push({ x: oppP.hip.x + k * 36, y: FLOOR, h: 0, targetH: 74, delay: Math.abs(k) * 0.06, life: 0.95, owner: this, hitSet: new Set(), plant: true });
        spawnPopup(this.head.x, this.head.y - 24, 'GAI RỪNG!', '#22c55e', 13);
      } else if (!isGodLike(oppP)) {
        const ft = { x: oppP.hip.x, y: FLOOR, target: oppP, owner: this, life: 2.9, tick: 0.3 };
        flytraps.push(ft); oppP.trappedBy = ft;
        spawnPopup(oppP.head.x, oppP.head.y - 26, 'CÂY ĂN THỊT!', '#4ade80', 14);
      }
    }
  }

  // 16. VUA
  this.kingPillarCd = Math.max(0, this.kingPillarCd - dt);
  if (this.skills.has('king') && !isInsideDomain() && this.stun <= 0) {
    const oppK = this.pickTarget(all);
    if (oppK && !oppK.dead) {
      this.kingCannonCd -= dt; this.kingArmyCd -= dt;
      if (this.kingCannonCd <= 0) {
        this.kingCannonCd = rand(5.5, 8.0);
        spawnPopup(this.head.x, this.head.y - 30, '!', '#fde047', 24);
        for (let k = 0; k < 6; k++) {
          const ang = (k / 6) * 6.283 + rand(-0.2, 0.2);
          kingCannons.push({ x: clamp(oppK.hip.x + Math.cos(ang) * 175, WALL_L + 45, WALL_R - 45), y: clamp(oppK.hip.y + Math.sin(ang) * 140, CEIL + 55, FLOOR - 40), tx: oppK.chest.x, ty: oppK.chest.y, owner: this, delay: 0.45, life: 1.15, fired: false, recoil: 0 });
        }
      } else if (this.kingArmyCd <= 0 && !isGravityRoom && miniSoldiers.filter(m => m.owner === this).length === 0) {
        this.kingArmyCd = 19.0; spawnPopup(this.head.x, this.head.y - 30, '!!', '#fde047', 24);
        for (let k = 0; k < 5; k++) {
          miniSoldiers.push({ owner: this, x: this.hip.x + rand(-85, 85), y: FLOOR - 14, hp: Math.max(12, this.totalMaxHp() * 0.15), maxHp: Math.max(12, this.totalMaxHp() * 0.15), dmg: Math.max(2, this.stat('damage') * 0.15), atkCd: rand(0.2, 0.6), swing: 0, life: 15.0, facing: this.facing, phase: rand(0, 6) });
        }
      }
    }
  }

  // 17. Giáp Lò Xo & Jetpack
  this.bounceCd = Math.max(0, this.bounceCd - dt);
  if (this.isSpring() && !this.ridingDragon && this.isGrounded() && this.stun <= 0 && this.bounceCd <= 0) {
    this.bounceCd = 0.42;
    for (const n of this.nodes) addV(n, this.facing * 3.2, -9.8);
    spawnRing(this.hip.x, FLOOR - 4, '#4ade80', 36, 3); playSFX('boing');
  }
  this.isJetpackFlying = false;
  if (this.hasJetpack() && this.stun <= 0 && this.freezeTimer <= 0 && this.netTimer <= 0 && this.vineTimer <= 0 && !this.trappedBy && this.webSnaredTimer <= 0 && !this.inCocoon && !this.ridingDragon) {
    const oppJ = this.pickTarget(all);
    if (oppJ && (oppJ.hip.y < this.hip.y - 50 || isLavaMap || isVoidMap || Math.sin(simTime * 1.1 + this.id) > -0.15)) {
      this.isJetpackFlying = true;
      const wantY = clamp(oppJ.hip.y - 45, CEIL + 95, FLOOR - 120);
      const lift = clamp((this.hip.y - wantY) * 0.028 + 0.60, 0.25, 1.08);
      for (const n of this.nodes) addV(n, 0, -lift);
      if (Math.random() < 0.6) spawnParts(this.chest.x - this.facing * 12 * this.scale, this.chest.y + 18 * this.scale, '#f97316', 1, 3.2, 12, 3.2);
    }
  }

  if (this.pixelTimer > 0) {
    this.pixelTimer -= dt;
    if (this.pixelTimer <= 0) {
      const ratio = clamp(this.pixelHp / Math.max(1, this.pixelMax), 0, 1);
      for (const p of Object.values(this.parts)) {
        if (p.broken) continue;
        p.hp = Math.max(1, p.max * ratio);
      }
      this.hp = Math.max(0, Math.round(this.totalHp()));
      spawnPopup(this.head.x, this.head.y - 24, 'HẾT PIXEL!', '#e2e8f0', 12);
    }
  }

  this.netTimer = Math.max(0, this.netTimer - dt);
  this.vineTimer = Math.max(0, this.vineTimer - dt);
  if (musicBoxTimer > 0 && !isGodLike(this) && !this.ridingDragon) {
    if (this.isGrounded() && Math.sin(simTime * 18 + this.id) > 0.6) addV(this.hip, 0, -4.5);
    return;
  }

  if (this.webSnaredTimer > 0) {
    this.webSnaredTimer -= dt; this.webStruggleTick -= dt;
    pullW(this.hip, this.webSnareX, this.webSnareY, 0.34, 0.22);
    if (this.webStruggleTick <= 0) {
      this.webStruggleTick = 0.55;
      if (Math.random() < this.stat('critRate') / 100) {
        this.webSnaredTimer = 0; this.webSnaredBy = null;
        spawnSparks(this.chest.x, this.chest.y, 0, 1, '#fff', 10, 7);
        spawnPopup(this.head.x, this.head.y - 24, 'CHÍ MẠNG CẮT TƠ!', '#4ade80', 14);
        playSFX('slashCrit');
      } else addV(this.hip, rand(-3, 3), rand(-2, 2));
    }
    return;
  }
  if (this.inCocoon) {
    if (this.inCocoon.life <= 0) this.inCocoon = null;
    else {
      this.webStruggleTick -= dt;
      if (this.webStruggleTick <= 0) {
        this.webStruggleTick = 0.24 / Math.max(0.5, this.stat('attackSpeed'));
        this.inCocoon.hitCount++;
        spawnParts(this.inCocoon.x + rand(-14, 14), this.inCocoon.y + rand(-18, 18), '#f8fafc', 3, 4, 12, 2.5);
        playSFX('hit', 0.6);
        if (this.inCocoon.hitCount >= 20) {
          this.inCocoon.life = 0; spawnRing(this.inCocoon.x, this.inCocoon.y, '#f8fafc', 65, 5);
          spawnPopup(this.head.x, this.head.y - 26, 'PHÁ KÉN!', '#4ade80', 15); this.inCocoon = null;
        }
      }
      return;
    }
  }
  if (this.netTimer > 0 || this.vineTimer > 0 || this.trappedBy) return;

  // Đấm Tụ Lực
  if (this.chargeTimer > 0) {
    if (this.stun > 0) { this.chargeTimer = 0; spawnPopup(this.head.x, this.head.y - 26, 'BỊ HỦY TỤ LỰC!', '#fb7185', 14); }
    else {
      this.chargeTimer -= dt;
      if (Math.random() < 0.55) {
        const a = Math.random() * 6.283, d = rand(28, 56);
        particles.push({ x: this.rHand.x + Math.cos(a) * d, y: this.rHand.y + Math.sin(a) * d, vx: -Math.cos(a) * 3.8, vy: -Math.sin(a) * 3.8, life: 12, maxLife: 12, color: '#fde047', size: 3, drag: 0.96, grav: 0 });
      }
      if (this.chargeTimer <= 0) {
        const oppC = this.pickTarget(all);
        if (oppC && !this.ridingDragon) {
          const d = Math.sign(oppC.hip.x - this.hip.x) || 1; this.facing = d;
          for (const n of this.nodes) addV(n, d * 24, -2);
        }
        this.startAttack('chargedPunch'); spawnRing(this.rHand.x, this.rHand.y, '#fde047', 120, 8);
        spawnPopup(this.head.x, this.head.y - 30, 'XUYÊN GIÁP!', '#fde047', 18); playSFX('explode');
      }
      return;
    }
  }

  if (this.beingTkBy && (this.beingTkBy.dead || this.beingTkBy.tkTarget !== this || this.beingTkBy.tkTimer <= 0 || this.beingTkBy.stun > 0)) this.beingTkBy = null;

  // 18. Bleed & Assassin
  if (this.bleedTimer > 0) {
    this.bleedTimer -= dt; this.bleedTick -= dt;
    if (gfxLevel >= 1 && Math.random() < (gfxLevel === 1 ? 0.2 : 0.45)) spawnParts(this.chest.x + rand(-8, 8), this.chest.y + rand(-8, 8), '#dc2626', 1, 2.5, 16, 2.8);
    if (this.bleedTick <= 0) {
      this.bleedTick = 0.35;
      dealDamage(this.bleedOwner, this, Math.max(2, this.totalMaxHp() * 0.014), this.chest.x, this.chest.y, 0, 0, false, 'hit', null, 'torso', false, false, false, false, false, true);
      addDecal(this.hip.x, FLOOR - 1, 'blood', 11);
    }
  }
  if (this.skills.has('assassin') && !this.assassinStealth && this.timeSinceHit >= 2.0 && this.stun <= 0 && !this.werewolfActive && !this.ridingDragon) {
    this.assassinStealth = true; spawnParts(this.hip.x, this.hip.y, '#94a3b8', 10, 5, 18, 3);
    spawnPopup(this.head.x, this.head.y - 24, 'ẨN THÂN!', '#c084fc', 13);
  }
  if (this.shadowPinTimer > 0) {
    this.shadowPinTimer -= dt; const t = this.shadowPinTarget;
    if (!t || t.dead) { this.shadowPinTarget = null; this.shadowPinTimer = 0; }
    else { if (!isGodLike(t)) t.stun = Math.max(t.stun, 0.15); pullW(t.lHand, t.chest.x - 28 * t.scale, t.chest.y - 16 * t.scale, 0.35, 0.25); pullW(t.rHand, t.chest.x + 28 * t.scale, t.chest.y - 16 * t.scale, 0.35, 0.25); }
  }

  // Iron Man Repulsor
  this.isHovering = false;
  if (this.ironManCount() >= 3 && this.stun <= 0 && this.freezeTimer <= 0 && !this.ridingDragon) {
    const opp0 = this.pickTarget(all);
    if (opp0 && !opp0.dead) {
      this.repulsorCd -= dt;
      if (this.repulsorCd <= 0 && (this.hasMech('rArm') || this.hasMech('lArm')) && dist(this.chest.x, this.chest.y, opp0.chest.x, opp0.chest.y) < 520) {
        this.repulsorCd = 1.65;
        const hand = this.hasMech('rArm') ? this.rHand : this.lHand;
        const a = Math.atan2(opp0.chest.y - hand.y, opp0.chest.x - hand.x) + this.aimJ(0.1);
        projectiles.push({ kind: 'repulsor', x: hand.x, y: hand.y, vx: Math.cos(a) * 20, vy: Math.sin(a) * 20, owner: this, life: 1.4, color: '#38bdf8', r: 6, dmg: this.stat('damage') * 0.72 });
        playSFX('repulsor'); spawnSparks(hand.x, hand.y, Math.cos(a), Math.sin(a), '#7dd3fc', 6, 7);
      }
      if ((this.hasMech('lLeg') || this.hasMech('rLeg')) && (opp0.hip.y < this.hip.y - 60 || isLavaMap || isVoidMap || Math.sin(simTime * 1.3 + this.id) > 0.2)) {
        this.isHovering = true;
        const wantY = clamp(opp0.hip.y - 35, CEIL + 95, FLOOR - 110);
        const lift = clamp((this.hip.y - wantY) * 0.025 + 0.58, 0.25, 1.05);
        for (const n of this.nodes) addV(n, 0, -lift);
        if (Math.random() < 0.55) spawnParts(this.lFoot.x, this.lFoot.y + 6, '#38bdf8', 1, 2.5, 10, 3);
        if (Math.random() < 0.55) spawnParts(this.rFoot.x, this.rFoot.y + 6, '#f97316', 1, 2.5, 10, 3);
      }
    }
  }

  // Hồi Phục
  if (this.skills.has('heal')) {
    this.healCd = Math.max(0, this.healCd - dt);
    const injured = this.hp < this.totalMaxHp() * 0.98 || Object.values(this.parts).some(p => p.broken);
    if (injured && this.healCd <= 0 && this.mp >= 15) {
      this.mp -= 15; this.healCd = 5.0;
      this.healHp(this.totalMaxHp() * 0.05, true);
      spawnParts(this.hip.x, this.hip.y, '#4ade80', 12, 5, 24, 3.2);
      spawnPopup(this.head.x, this.head.y - 24, 'HỒI PHỤC (-15MP)', '#4ade80', 12);
    }
  }

  // Thiên Tài
  if (this.skills.has('genius')) {
    this.geniusTimer += dt;
    if (this.geniusTimer >= 1) { this.geniusTimer -= 1; this.geniusBonus += 0.045; }
  }

  // Burn DOT
  if (this.burnTimer > 0) {
    this.burnTimer -= dt; this.burnTick -= dt;
    if (this.burnTick <= 0) {
      this.burnTick = 0.25;
      dealDamage(this.burnOwner, this, 2.5, this.chest.x, this.chest.y, 0, 0, false, 'flame', null, 'torso', false, false, false, false, false, true);
    }
  }

  if (koTimer > 0 || winnerText !== '') {
    this.burnTimer = 0;
    this.bleedTimer = 0;
    this.shockTimer = 0;
    this.freezeTimer = 0;
    this.stun = 0;
    this.cryTimer = 0;
    this.sleepTimer = 0;
    this.confuseTimer = 0;
    this.unyieldingActive = false;
    this.chargeTimer = 0;
    this.wallBreakStep = 0;
    this.auraFarmTimer = 0;
    this.releaseAllLinks();
    this.state = 'IDLE';
    this.commitMode = 'HOLD';
    return;
  }

  this.giantTimer = Math.max(0, this.giantTimer - dt);
  this.shrinkTimer = Math.max(0, this.shrinkTimer - dt);
  const ns = this.calcScale();
  if (Math.abs(ns - this.scale) > 0.01) { this.scale = ns; this.updateBoneLens(); }

  // Uống nước
  if (this.skills.has('chairSip') && !this.chairUsed && this.timeSinceHit >= 5 && this.stun <= 0 && !this.beingTkBy && !this.ridingDragon) {
    this.chairUsed = true; this.chairBuffMult = 1.2;
    queueCam({ type: 'chair', fighter: this, timer: 2.0, maxTimer: 2.0 });
    spawnPopup(this.head.x, this.head.y - 30, 'UỐNG NƯỚC ×1.2!', '#38bdf8', 16);
    playSFX('anime'); return;
  }

  if (this.stat('hpRegen') > 0 && !this.unyieldingActive) this.healHp(this.stat('hpRegen') * dt, false);
  for (const p of Object.values(this.parts)) p.paralyze = Math.max(0, p.paralyze - dt);

  if (this.freezeTimer > 0) { this.freezeTimer = Math.max(0, this.freezeTimer - dt); return; }
  if (this.beingTkBy) return;
  if (this.confuseTimer > 0) { this.confuseTimer = Math.max(0, this.confuseTimer - dt); if (Math.random() < 0.05) spawnPopup(this.head.x, this.head.y - 26, '???', '#e2e8f0', 14); return; }
  if (this.cryTimer > 0) { this.cryTimer -= dt; if (Math.random() < 0.35) spawnParts(this.head.x + this.facing * 8, this.head.y, '#38bdf8', 2, 3.5, 16, 2.8); return; }
  if (this.sleepTimer > 0) {
    this.sleepTimer -= dt; if (Math.random() < 0.06) spawnPopup(this.head.x + 10, this.head.y - 22, 'Zzz', '#bae6fd', 13);
    if (this.sleepTimer <= 0) { this.healHp(this.totalMaxHp() * 0.5, false); spawnPopup(this.head.x, this.head.y - 26, '+50% HP!', '#4ade80', 15); }
    return;
  }

  // Ăn Xác AI
  if (this.eatTarget) {
    const c = this.eatTarget;
    if (!c.dead || c.corpseEaten || c.corpseDrained || c.godWaiting || c.trueGodWaiting || c.evilWaiting || c.bloodGodWaiting || c.portalGodWaiting || Registry.isWaitingRevive(c) || this.stun > 0) this.eatTarget = null;
    else {
      const dxC = c.hip.x - this.hip.x;
      if (Math.abs(dxC) > 48 * this.scale) { this.facing = dxC >= 0 ? 1 : -1; addV(this.hip, this.facing * 1.4 * Math.min(2.6, this.stat('speed')), 0); }
      else {
        this.eatTick -= dt;
        if (this.eatTick <= 0) {
          this.eatTick = 0.42; const left = PART_KEYS.filter(pk => !c.eatenParts[pk]);
          if (left.length) {
            const pk = left[0]; c.eatenParts[pk] = true; const anc = c.partAnchor(pk);
            spawnParts(anc.x, anc.y, '#ef4444', 8, 5, 18, 3); playSFX('eat');
            spawnPopup(this.head.x, this.head.y - 22, `ĂN ${PART_LABELS[pk].toUpperCase()}!`, '#fca5a5', 11);
            this.healHp(this.totalMaxHp() * 0.14, true);
            if (left.length === 1) {
              c.corpseEaten = true; this.healAllPartsFull(); this.eatTarget = null;
              spawnRing(this.hip.x, this.hip.y, '#4ade80', 80, 5);
              spawnPopup(this.head.x, this.head.y - 28, 'HỒI PHỤC HOÀN TOÀN!', '#4ade80', 15);
            }
          } else { c.corpseEaten = true; this.eatTarget = null; }
        }
      }
      return;
    }
  } else if (this.skills.has('eatCorpse') && this.stun <= 0 && !this.ridingDragon && (this.hp < this.totalMaxHp() * 0.85 || Object.values(this.parts).some(p => p.broken))) {
    const edible = all.find(o => o !== this && o.dead && !o.corpseEaten && !o.corpseDrained && !o.godWaiting && !o.trueGodWaiting && !o.evilWaiting && !o.bloodGodWaiting && !(o.portalGodWaiting || Registry.isWaitingRevive(o)) && dist(this.hip.x, this.hip.y, o.hip.x, o.hip.y) < 340);
    if (edible) { this.eatTarget = edible; this.eatTick = 0.28; spawnPopup(this.head.x, this.head.y - 24, 'ĐÁNH HƠI XÁC...', '#fca5a5', 12); return; }
  }

  // Werewolf Maul
  if (this.wolfMaulTimer > 0) {
    this.wolfMaulTimer -= dt; this.wolfMaulTick -= dt; const t = this.wolfMaulTarget;
    if (!t || t.dead || this.wolfMaulTimer <= 0 || this.stun > 0) {
      if (t && !t.dead) { const dir = Math.sign(t.hip.x - this.hip.x) || this.facing; for (const n of t.nodes) addV(n, dir * 13, -5); }
      this.wolfMaulTarget = null; this.wolfMaulTimer = 0; this.state = 'RUN'; return;
    }
    const shakeX = Math.sin(simTime * 34) * 18;
    pullW(this.hip, t.chest.x - this.facing * 20 * this.scale, t.chest.y - 4, 0.38, 0.2);
    pullW(this.head, t.chest.x + shakeX * 0.5, t.chest.y - 10, 0.45, 0.2);
    pullW(t.chest, t.chest.x - shakeX * 0.4, t.chest.y, 0.25, 0.2);
    if (!isGodLike(t)) t.stun = Math.max(t.stun, 0.22);
    if (this.wolfMaulTick <= 0) {
      this.wolfMaulTick = 0.20;
      if (!isGodLike(t)) { t.bleedTimer = Math.max(t.bleedTimer, 4.5); t.bleedOwner = this; }
      dealDamage(this, t, this.stat('damage') * 0.52, t.chest.x, t.chest.y, shakeX * 0.25, -2, false, 'hit', 'CẮN XÉ!', 'torso', true);
    }
    return;
  }

  // Liên hoàn vỡ sàn
  if (this.wallBreakStep > 0) {
    this.advanceWallBreaker(dt);
    return;
  }

  // Aura Farming
  if (this.auraFarmTimer > 0) {
    this.auraFarmTimer -= dt;
    if (this.auraWalkToWall) {
      const wx = this.auraWallSide === -1 ? WALL_L + 16 * this.scale : WALL_R - 16 * this.scale;
      const dxW = wx - this.hip.x;
      if (Math.abs(dxW) > 14 * this.scale && this.auraFarmTimer > 1.8) {
        this.facing = dxW >= 0 ? 1 : -1;
        this.state = 'RUN';
        addV(this.hip, this.facing * 1.15 * Math.min(3.0, this.stat('speed')), 0);
        return;
      }
      this.auraWalkToWall = false;
      this.auraX = wx;
      this.facing = -this.auraWallSide;
      this.state = 'IDLE';
    }
    this.hip.x = this.auraX; this.hip.ox = this.auraX; this.chest.ox = this.chest.x;
    if (Math.random() < 0.4) spawnParts(this.hip.x + rand(-24, 24), this.hip.y + rand(-36, 36), '#a855f7', 2, 3.2, 20, 3);
    if (this.auraFarmTimer <= 0) {
      this.state = 'RUN';
      spawnRing(this.hip.x, this.hip.y, '#c084fc', 360, 10);
      spawnPopup(this.head.x, this.head.y - 32, 'AURA HOÀN TẤT — HOẢNG SỢ!', '#e9d5ff', 17);
      for (const o of all) {
        if (o === this || o.dead || isGodLike(o) || Registry.isFriendly(this, o)) continue;
        o.auraDebuffTimer = 10.0;
        o.auraFearTimer = 10.0;
        spawnPopup(o.head.x, o.head.y - 24, 'HOẢNG SỢ!', '#c084fc', 13);
      }
    }
    return;
  }

  if (this.skills.has('superLuck') && Math.random() < 0.0085) {
    const opp = this.pickTarget(all);
    if (opp && !opp.dead && !opp.isDragonProxy) {
      const ev = Math.random();
      if (ev < 0.36) { if (!isGodLike(opp)) opp.stun = 0.55; dealDamage(this, opp, 6, opp.head.x, opp.head.y, 0, -2, false, 'hit', 'CẮN LƯỠI!', 'head', false); }
      else if (ev < 0.68) { lightnings.push({ x: opp.hip.x, life: 0.32, owner: this }); playSFX('lightning'); dealDamage(this, opp, 10, opp.chest.x, opp.chest.y, 0, -6, false, 'hit', 'SÉT ĐÁNH NHẦM!', 'torso', false); }
      else if (matchConfig.dropWeapons && droppedWeapons.length < 3) {
        droppedWeapons.push({ id: ['bazooka', 'longSword', 'pan', 'scythe', 'hammer'][Math.floor(Math.random() * 5)], x: this.hip.x + rand(-25, 25), y: CEIL + 40, vx: 0, vy: 0, rot: 0, vrot: 0.08, pickupCd: 0.2, grounded: false });
        spawnPopup(this.head.x, this.head.y - 24, 'LỘC RƠI!', '#fef08a', 13);
      }
    }
  }

  // Active grapples
  if (this.lockTimer > 0) {
    this.lockTimer -= dt; this.lockTick -= dt; const t = this.lockTarget;
    if (!t || t.dead || this.stun > 0 || this.lockTimer <= 0) { this.lockTarget = null; this.lockTimer = 0; this.state = 'RUN'; return; }
    pullW(t.hip, this.hip.x + this.facing * 28 * this.scale, this.hip.y, 0.3, 0.22);
    if (!isGodLike(t)) t.stun = 0.2;
    if (this.lockTick <= 0) { this.lockTick = 0.25; dealDamage(this, t, this.stat('damage') * 0.65, t.chest.x, t.chest.y, 0, 0, false, 'hit', this.lockPart.includes('Arm') ? 'BẺ TAY!' : 'BẺ CHÂN!', this.lockPart, true); }
    return;
  }
  if (this.tkTimer > 0) {
    this.tkTimer -= dt; const t = this.tkTarget;
    if (!t || t.dead || this.stun > 0 || this.tkTimer <= 0) {
      if (t && !t.dead) { t.beingTkBy = null; const td = t.hip.x >= this.hip.x ? 1 : -1; for (const n of t.nodes) addV(n, td * 17, -6); spawnPopup(t.head.x, t.head.y - 20, 'QUĂNG!', '#c084fc', 15); }
      this.tkTarget = null; this.tkTimer = 0; this.state = 'RUN'; return;
    }
    this.tkPhase += dt; const cy = Math.floor(this.tkPhase / 0.30);
    const gy = cy % 2 === 0 ? CEIL + 58 : FLOOR - 42, gx = clamp(this.hip.x + this.facing * 200, WALL_L + 75, WALL_R - 75);
    pullW(t.hip, gx, gy, 0.25, 0.16); pullW(t.chest, gx + Math.sin(this.tkPhase * 18) * 20, gy - 22, 0.22, 0.16);
    if (!isGodLike(t)) t.stun = 0.28;
    if (Math.abs(t.hip.y - FLOOR) < 58 && cy % 2 === 1 && Math.random() < 0.18) { dealDamage(this, t, this.stat('damage') * 0.55, t.hip.x, FLOOR - 8, 0, -5, false, 'hit', 'ĐẬP!', 'torso', false); spawnRing(t.hip.x, FLOOR, '#c084fc', 72, 5); shake = Math.max(shake, 11); }
    if (Math.abs(t.hip.y - CEIL) < 72 && cy % 2 === 0 && Math.random() < 0.18) { dealDamage(this, t, this.stat('damage') * 0.44, t.hip.x, CEIL + 12, 0, 5, false, 'hit', 'ĐẬP TRẦN!', 'head', false); spawnRing(t.hip.x, CEIL + 12, '#c084fc', 64, 4); shake = Math.max(shake, 9); }
    return;
  }
  if (this.suplexTimer > 0) {
    this.suplexTimer -= dt; const t = this.suplexTarget;
    if (!t || t.dead || this.stun > 0) { this.suplexTarget = null; this.suplexTimer = 0; this.state = 'RUN'; return; }
    const p = 1 - this.suplexTimer / 0.62;
    const armNode = this.suplexArm === 'lArm' ? t.lHand : t.rHand;
    const arcA = -this.facing * (0.4 + p * Math.PI * 1.15);
    const gx = this.hip.x + Math.sin(arcA) * 66 * this.scale;
    const gy = this.hip.y - Math.cos(arcA) * 62 * this.scale;
    pullW(armNode, this.rHand.x, this.rHand.y, 0.50, 0.2);
    pullW(t.chest, gx, gy, 0.34, 0.18);
    if (!isGodLike(t)) t.stun = 0.5;
    if (this.suplexTimer <= 0) {
      dealDamage(this, t, this.stat('damage') * 1.80, t.chest.x, FLOOR - 8, -this.facing * 10, 14, true, 'explode', 'QUẬT TAY!', 'torso', true);
      if (!isGodLike(t)) t.stun = Math.max(t.stun, 0.85);
      spawnRing(t.chest.x, FLOOR, '#fbbf24', 115, 6); addDecal(t.chest.x, FLOOR - 2, 'crack', 28);
      this.suplexTarget = null; this.state = 'RUN';
    }
    return;
  }
  if (this.biteTimer > 0) {
    this.biteTimer -= dt; this.biteTick -= dt; const t = this.biteTarget;
    if (!t || t.dead || this.biteTimer <= 0 || this.stun > 0) {
      if (t && !t.dead) { const push = this.hip.x < t.hip.x ? -1 : 1; addV(this.head, push * 9.5, -4.5); }
      this.biteTarget = null; this.biteTimer = 0; this.state = 'RUN'; return;
    }
    pullW(this.head, t.chest.x, t.chest.y - 6, 0.45, 0.22);
    if (!isGodLike(t)) { t.stun = Math.max(t.stun, 0.08); t.bleedTimer = Math.max(t.bleedTimer, 4.0); t.bleedOwner = this; }
    if (this.biteTick <= 0) {
      this.biteTick = 0.22;
      dealDamage(this, t, Math.max(1, this.stat('damage') * 0.25), t.chest.x, t.chest.y, rand(-2, 2), -2, false, 'hit', 'CHẢY MÁU!', 'torso', true);
    }
    return;
  }
  if (this.grabTimer > 0) {
    this.grabTimer -= dt; const t = this.grabTarget;
    if (!t || t.dead || this.stun > 0) { this.grabTarget = null; this.grabTimer = 0; this.state = 'RUN'; return; }
    const spinA = this.grabTimer * 14;
    pullW(t.hip, this.hip.x + Math.cos(spinA) * 34 * this.scale, this.hip.y - 26 * this.scale, 0.35, 0.18);
    if (!isGodLike(t)) t.stun = 0.25;
    if (this.grabTimer <= 0) {
      const td = this.hip.x < W / 2 ? 1 : -1;
      for (const n of t.nodes) addV(n, td * 17.5, -9.5);
      dealDamage(this, t, this.stat('damage') * 0.85, t.chest.x, t.chest.y, td * 4, -2, false, 'hit', 'QUĂNG!', 'torso', true);
      spawnRing(this.hip.x, this.hip.y, this.accent, 54, 4); this.grabTarget = null; this.state = 'RUN';
    }
    return;
  }
  if (this.swingTimer > 0) {
    this.swingTimer -= dt; const t = this.swingTarget;
    if (!t || t.dead || this.stun > 0) { this.swingTarget = null; this.swingTimer = 0; this.state = 'RUN'; return; }
    const sa = (1.1 - this.swingTimer) * 18;
    pullW(t.hip, this.hip.x + Math.cos(sa) * 58 * this.scale, this.hip.y + Math.sin(sa) * 28 * this.scale, 0.42, 0.18);
    if (!isGodLike(t)) t.stun = 0.35;
    if (this.swingTimer <= 0) {
      const d = this.hip.x < W / 2 ? 1 : -1;
      for (const n of t.nodes) addV(n, d * 24, -5);
      dealDamage(this, t, this.stat('damage') * 1.15, t.chest.x, t.chest.y, d * 18, -5, true, 'explode', 'NÉM ĐẬP TƯỜNG!', 'torso', true);
      this.swingTarget = null; this.state = 'RUN';
    }
    return;
  }
  if (this.collarTimer > 0) {
    this.collarTimer -= dt; this.collarTick -= dt; const t = this.collarTarget;
    if (!t || t.dead || this.stun > 0 || this.collarTimer <= 0) { this.collarTarget = null; this.collarTimer = 0; this.state = 'RUN'; return; }
    pullW(t.head, this.hip.x + this.facing * 32 * this.scale, this.hip.y - 44 * this.scale, 0.38, 0.22);
    if (!isGodLike(t)) t.stun = 0.25;
    if (this.collarTick <= 0) {
      this.collarTick = 0.24;
      dealDamage(this, t, this.stat('damage') * 0.72, t.head.x, t.head.y, this.facing * 3, -1, false, 'hit', 'CRIT!', 'head', true, true, false, true);
      if (Math.random() < (t.stat('critRate') + 10) / 100) {
        this.stun = 0.42; addV(this.chest, -this.facing * 12, -4);
        spawnPopup(t.head.x, t.head.y - 24, 'PHẢN CRIT THOÁT!', '#4ade80', 14);
        this.collarTarget = null; this.collarTimer = 0; this.state = 'RUN';
      }
    }
    return;
  }
  if (this.mountTimer > 0) {
    this.mountTimer -= dt; this.mountTick -= dt; const t = this.mountTarget;
    if (!t || t.dead || this.stun > 0 || this.mountTimer <= 0) { this.mountTarget = null; this.mountTimer = 0; this.state = 'RUN'; return; }
    pullW(this.hip, t.chest.x - this.facing * 6 * this.scale, t.chest.y - 10 * this.scale, 0.42, 0.24);
    if (this.mountTick <= 0) {
      this.mountTick = 0.2;
      dealDamage(this, t, this.stat('damage') * 0.52, t.head.x, t.head.y, rand(-2, 2), 3, false, 'slap', 'BỐP!', 'head', true);
      if (!isGodLike(t)) t.stun = Math.max(t.stun, 0.32);
    }
    return;
  }

  if (this.burstLeft > 0) {
    this.burstTimer -= dt;
    if (this.burstTimer <= 0) {
      const t = this.pickTarget(all); if (t) this.fireRanged(t, 'rifle');
      this.burstLeft--; this.burstTimer = 0.11;
    }
  }

  if (this.stun > 0) {
    this.stun = Math.max(0, this.stun - dt);
    if (!this.werewolfActive && this.stun > 0 && this.stun < 0.14 && this.hurtFlash <= 0.2
      && this.isGrounded() && this.techRollCd <= 0 && this.aiEvasiveCd <= 0 && Math.random() < 0.015) {
      this.techRollCd = 4.0; this.aiEvasiveCd = 3.0; this.stun = 0; this.state = 'DODGE'; this.stateTimer = 0.3; this.defenseReactionCd = 0.65;
      this.dodgeDir = Math.random() < 0.5 ? 1 : -1;
      for (const n of this.nodes) addV(n, this.dodgeDir * 9, -5.5);
      spawnParts(this.hip.x, this.hip.y + 28 * this.scale, '#cbd5e1', 6, 4, 16, 3.5);
      spawnPopup(this.hip.x, this.hip.y - 25, 'LỘN!', '#bae6fd', 12);
    }
    return;
  }


  // Xóa Sổ
  if (!this.werewolfActive && this.isSkillReady('erase') && projectiles.some(p => p.owner !== this && dist(p.x, p.y, this.chest.x, this.chest.y) < 220)) {
    this.useSkillCost('erase'); let cnt = 0;
    for (let i = projectiles.length - 1; i >= 0; i--) { const p = projectiles[i]; if (p.owner !== this && dist(p.x, p.y, this.chest.x, this.chest.y) < 310) { VFX.skill('erase', { x: p.x, y: p.y, scale: this.scale }); spawnParts(p.x, p.y, '#e2e8f0', 5, 4, 14, 2.5); projectiles.splice(i, 1); cnt++; } }
    for (let i = nets.length - 1; i >= 0; i--) if (nets[i].owner !== this) { VFX.skill('erase', { x: nets[i].x, y: nets[i].y, scale: this.scale }); nets.splice(i, 1); cnt++; }
    for (let i = droppedWeapons.length - 1; i >= 0; i--) if (!droppedWeapons[i].grounded && dist(droppedWeapons[i].x, droppedWeapons[i].y, this.chest.x, this.chest.y) < 240) { VFX.skill('erase', { x: droppedWeapons[i].x, y: droppedWeapons[i].y, scale: this.scale }); droppedWeapons.splice(i, 1); cnt++; }
    VFX.skill('erase', { x: this.rHand.x, y: this.rHand.y, scale: this.scale });
    spawnRing(this.rHand.x, this.rHand.y, '#ffffff', 165, 6);
    spawnPopup(this.head.x, this.head.y - 28, `XÓA SỔ (${cnt})!`, '#f8fafc', 16);
    playSFX('timestop'); return;
  }

  // Cưỡi Rồng
  if (this.ridingDragon && !this.ridingDragon.dead) {
    const opp = this.pickTarget(all);
    if (opp && Math.abs(opp.hip.x - this.hip.x) > 16) this.facing = opp.hip.x >= this.hip.x ? 1 : -1;
    if (this.stateTimer > 0) {
      this.stateTimer -= dt;
      if (this.state === 'BEAM' && this.beamCharge > 0 && this.stateTimer < 0.25 && opp) { this.fireBeam(opp); this.beamCharge = 0; }
      if (this.stateTimer <= 0) this.state = 'RUN'; return;
    }
    if (opp && !opp.dead) {
      const d = dist(this.hip.x, this.hip.y, opp.hip.x, opp.hip.y), w = this.getWeapon();
      if (w.type === 'ranged' && this.weaponCd <= 0 && d < w.range && this.canUse('rArm')) {
        if (w.id === 'nuke' && !this.nukeUsed) { this.triggerNuke(); return; }
        this.fireRanged(opp, w.id); return;
      }
      if (w.type !== 'ranged' && this.cooldown <= 0 && d < (110 + w.range * 0.8) * this.scale) { this.startAttack(this.pickStyleAttack()); return; }
      if (this.cooldown <= 0 && Math.random() < 0.045) this.tryCastSkill(opp, all, d, Math.abs(opp.hip.x - this.hip.x), opp.hip.y - this.hip.y);
    }
    return;
  }

  // Nhện Người trần
  if (this.skills.has('manSpider') && !this.werewolfActive && !isGravityRoom) {
    this.spiderWebCd -= dt; this.spiderThreadCd -= dt;
    const snaredEnemy = all.find(o => o !== this && !o.dead && o.webSnaredTimer > 0 && o.webSnaredBy === this && !o.inCocoon);
    if (snaredEnemy) {
      const cornerX = snaredEnemy.hip.x < W / 2 ? WALL_L + 46 : WALL_R - 46, cornerY = CEIL + 72;
      pullW(this.hip, snaredEnemy.hip.x, CEIL + 48, 0.28, 0.22);
      if (dist(this.hip.x, this.hip.y, snaredEnemy.hip.x, snaredEnemy.hip.y) < 76) {
        snaredEnemy.webSnareX += (cornerX - snaredEnemy.webSnareX) * 0.14;
        snaredEnemy.webSnareY += (cornerY - snaredEnemy.webSnareY) * 0.14;
        if (Math.abs(snaredEnemy.webSnareX - cornerX) < 32) {
          snaredEnemy.webSnaredTimer = 0; snaredEnemy.webSnaredBy = null;
          const coc = { x: cornerX, y: cornerY + 12, target: snaredEnemy, owner: this, life: 10.0, maxLife: 10.0, hitCount: 0, tick: 0.3, burning: false, burnTimer: 0 };
          cocoons.push(coc); snaredEnemy.inCocoon = coc; playSFX('web');
          spawnRing(cornerX, cornerY, '#f8fafc', 65, 5); spawnPopup(cornerX, cornerY - 26, 'ĐÓNG KÉN!', '#f8fafc', 15);
        }
      }
      return;
    }
    if (this.spiderCeilMode) {
      const oppS = this.pickTarget(all);
      if (oppS && Math.abs(oppS.hip.x - this.hip.x) > 40) this.spiderCeilDir = Math.sign(oppS.hip.x - this.hip.x);
      else if (this.hip.x < WALL_L + 70) this.spiderCeilDir = 1;
      else if (this.hip.x > WALL_R - 70) this.spiderCeilDir = -1;
      if (this.spiderWebCd <= 0 && spiderWebs.filter(w => w.owner === this).length < 4) {
        this.spiderWebCd = rand(2.2, 3.6);
        spiderWebs.push({ x: clamp(this.hip.x, WALL_L + 40, WALL_R - 40), y1: CEIL + 4, y2: Math.min(FLOOR - 48, CEIL + rand(230, 440)), owner: this, life: 14.0, sway: rand(0, 6), burning: false, burnProgress: 0 });
        playSFX('web'); spawnPopup(this.head.x, this.head.y + 32, 'GIĂNG TƠ!', '#f8fafc', 12);
      }
      if (this.spiderCeilTimer <= 0) { this.spiderCeilMode = false; for (const n of this.nodes) addV(n, this.spiderCeilDir * 5, 5); }
      return;
    } else if (this.spiderCeilTimer <= -3.5 && Math.random() < 0.025) {
      this.spiderCeilMode = true; this.spiderCeilTimer = rand(3.5, 5.5);
      for (const n of this.nodes) {
        addV(n, 0, -8.5);
        if (n.y - n.oy < -8.5) n.oy = n.y + 8.5;
      }
      playSFX('web');
    }
  }

  const opp = this.pickTarget(all);
  if (!opp) { this.state = 'IDLE'; return; }
  if (this.state === 'IDLE') this.state = 'RUN';

  const dx = opp.hip.x - this.hip.x, dy = opp.hip.y - this.hip.y, d = Math.hypot(dx, dy), absDx = Math.abs(dx);
  const grounded = this.isGrounded(), nw = this.nearWall();

  // Chủ động kích hoạt kỹ năng đặc biệt của THÁNH KHÍ
  if (!this.werewolfActive && this.stun <= 0 && !opp.dead) {
    if (this.weaponId === 'holySword' && this.excaliburCd <= 0 && !opp.isDragonProxy) {
      this.excaliburCd = 20.0;
      excaliburs.push({ owner: this, x: this.hip.x, facing: this.facing, life: 1.05, maxLife: 1.05, hitDone: false });
      playSFX('excalibur'); shake = Math.max(shake, 22); flashAlpha = 0.45;
      spawnPopup(this.head.x, this.head.y - 36, 'EXCALIBUR!!', '#fef08a', 24);
      return;
    }
    if (this.weaponId === 'divineShield' && this.ironMaidenCd <= 0 && !opp.isDragonProxy && !opp.inIronMaiden && d < 360) {
      this.ironMaidenCd = 20.0;
      const im = { x: opp.hip.x, y: opp.hip.y, target: opp, owner: this, life: 2.6, maxLife: 2.6, tick: 0.35, totalDealt: 0, maxTotal: opp.totalMaxHp() * 0.50 };
      ironMaidens.push(im); opp.inIronMaiden = im;
      playSFX('ironMaiden'); shake = Math.max(shake, 16);
      spawnRing(opp.hip.x, opp.hip.y, '#94a3b8', 110, 8);
      spawnPopup(opp.head.x, opp.head.y - 34, 'TRINH NỮ SẮT!', '#e2e8f0', 18);
      return;
    }
    if (this.weaponId === 'divineSpear' && this.divineSpearCd <= 0 && d < 185 * this.scale) {
      this.divineSpearCd = 15.0;
      for (const n of this.nodes) addV(n, this.facing * 20, -2);
      this.startAttack('divinePierce');
      spawnRing(this.rHand.x, this.rHand.y, '#fef08a', 90, 6);
      spawnPopup(this.head.x, this.head.y - 32, 'THƯƠNG XUYÊN PHÁ!', '#fde047', 17);
      return;
    }
  }

  if (this.arrogantPauseTimer > 0) { this.arrogantPauseTimer -= dt; return; }
  if (this.personality === 'arrogant' && !this.werewolfActive && this.arrogantPauseCd <= 0 && opp.hp < opp.totalMaxHp() * 0.45 && d > 110 && d < 280 && Math.random() < 0.03) {
    this.arrogantPauseCd = 6.0; this.arrogantPauseTimer = 0.42;
    spawnPopup(this.head.x, this.head.y - 26, 'HÈN QUÁ!', '#fde047', 13); return;
  }

  if (Math.hypot(this.hip.x - this.lastX, this.hip.y - this.lastY) < 10 * dt && this.state === 'RUN') this.stuckTimer += dt;
  else this.stuckTimer = Math.max(0, this.stuckTimer - dt * 2);
  this.lastX = this.hip.x; this.lastY = this.hip.y;

  const _isManual = typeof ManualMode !== 'undefined' && ManualMode.isControlling(this);
  if (!_isManual && !['WALL_CLIMB', 'DODGE'].includes(this.state)) {
    if (opp.isInvisible() && !this.werewolfActive) {
      if (Math.random() < 0.03 && this.facingFlipCd <= 0) { this.facing = Math.random() < 0.5 ? -1 : 1; this.facingFlipCd = 0.28; }
    } else if (absDx > 20 && this.facingFlipCd <= 0) {
      const want = dx >= 0 ? 1 : -1;
      if (want !== this.facing) { this.facing = want; this.facingFlipCd = 0.14; }
    }
  }
  if (this.state === 'BLOCK') this.guardActiveTime += dt; else this.guardActiveTime = 0;

  // v13: Fix AI giữ khoảng cách kiting cho toàn bộ vũ khí tầm xa
  const curWep = this.getWeapon();
  if (!_isManual && curWep.type === 'ranged' && this.canUse('rArm') && !this.werewolfActive && !this.demonKingActive && !this.bloodGodActive && !isGodLike(this)) {
    const rMin = Math.min(curWep.range * 0.45, 240), rMax = Math.min(curWep.range * 0.80, 440);
    this.commitMode = d < rMin ? 'RETREAT' : (d > rMax ? 'RUSH' : 'HOLD');
    if (d < 145 && nw !== 0 && grounded && this.jumpCooldown <= 0) {
      const nearLeftWall = this.hip.x - WALL_L < 76 * this.scale;
      const nearRightWall = WALL_R - this.hip.x < 76 * this.scale;
      const centerDir = nearLeftWall ? 1 : (nearRightWall ? -1 : -nw);
      const vaultingTowardEnemy = (nearLeftWall || nearRightWall) && nw === centerDir;
      this.jump(centerDir * 12, vaultingTowardEnemy ? -18 : -15);
    }
  } else if (!_isManual) {
    this.commitTimer -= dt;
    if (this.commitTimer <= 0) {
      this.commitTimer = rand(0.9, 2.2);
      const ps = this.personality;
      if (this.werewolfActive || ps === 'tough' || ps === 'reckless' || ps === 'hothead') this.commitMode = 'RUSH';
      else if (ps === 'timid' && this.hp < this.totalMaxHp() * 0.5) this.commitMode = 'RETREAT';
      else this.commitMode = 'RUSH';
    }
  }

  if (isVoidMap && grounded && this.jumpCooldown <= 0 && !this.isHovering && !this.isJetpackFlying) {
    const lookX = this.hip.x + this.facing * 52;
    if (!hasSolidFloorAt(lookX) || (isWindmillMap && (this.hip.x < 310 || this.hip.x > 890))) {
      const centerDir = this.hip.x < W / 2 ? 1 : -1;
      this.jump(centerDir * 9.5, -13.8);
    }
  }

  // Nhặt vũ khí
  this._pickupTarget = null;
  if (!this.werewolfActive && this.weaponId === 'none' && matchConfig.dropWeapons && droppedWeapons.length > 0 && this.canUse('rArm') && Registry.canPickupWeapon(this)) {
    let nearest = null, nearestDistance = 220;
    for (const dw of droppedWeapons) {
      const dWeapon = dist(this.hip.x, this.hip.y, dw.x, dw.y);
      if (dw.pickupCd <= 0 && dWeapon < nearestDistance) { nearest = dw; nearestDistance = dWeapon; }
    }
    this._pickupTarget = nearest;
    if (nearest && nearestDistance >= (this.personality === 'sly' ? 68 : 44) * this.scale) {
      this.commitMode = 'RUSH';
      this.facing = nearest.x >= this.hip.x ? 1 : -1;
    } else if (nearest) {
      this.weaponId = nearest.id;
      if (nearest.id === 'divineShield') this.divineShieldActive = true;
      droppedWeapons.splice(droppedWeapons.indexOf(nearest), 1);
      this._pickupTarget = null;
      spawnPopup(this.head.x, this.head.y - 16, `NHẶT ${WMAP[this.weaponId].name.toUpperCase()}`, '#fef08a', 11);
    }
  }

  if (this.skills.has('manSpider') && !this.werewolfActive && this.spiderThreadCd <= 0 && this.state === 'RUN') {
    if (this.weaponId === 'none' && droppedWeapons.length > 0 && Math.random() < 0.05) {
      const dw = droppedWeapons[0]; this.spiderThreadCd = 3.0; this.fireSpiderThread(dw.x, dw.y); return;
    } else if (d > 140 && d < 420 && Math.random() < 0.03) {
      this.spiderThreadCd = 3.6; this.fireSpiderThread(opp.chest.x, opp.chest.y); return;
    }
  }

  if (this.stateTimer <= 0 && this.state === 'WALL_CLIMB') {
    this.launchFromWall(opp, false);
    return;
  }
  if (this.stateTimer <= 0 && ['DODGE', 'BLOCK', 'SHOELACE', 'TAUNT', 'BEAM', 'VAULT', 'SLIDE'].includes(this.state)) {
    if (this.state === 'VAULT') {
      this.facing = -(this.vaultDir || -this.facing);
      this.vaultTarget = null;
    }
    this.state = 'RUN';
    this.stateTimer = 0;
    this.slipTimer = 0;
  }

  if (_isManual && this.state === 'BLOCK' && !ManualMode.isHoldingBlock(this)) {
    this.state = 'RUN'; this.stateTimer = 0;
  }
  if (this.stateTimer > 0 || this.state === 'ATTACK') {
    if (this.stateTimer > 0) this.stateTimer -= dt;
    if (this.state === 'ATTACK' && this.stateTimer <= 0) {
      const w = this.getWeapon();
      const comboChance = this.personality === 'strong' || this.personality === 'reckless' ? 0.68 : 0.5;
      const cReach = w.type === 'ranged' ? 72 : (112 + w.range * 0.65);
      if (!_isManual && d < cReach * this.scale && this.comboCount < (w.rapid ? 4 : 2) && Math.random() < (w.rapid ? 0.85 : comboChance)) {
        this.comboCount++; this.startAttack(this.werewolfActive ? 'wolfClaw' : (w.rapid ? 'jab' : this.pickStyleAttack()));
      } else {
        this.comboCount = 0; this.state = 'RUN';
        this.cooldown = (w.rapid ? w.cd : rand(0.10, 0.24)) / Math.max(0.35, this.stat('attackSpeed'));
      }
      return;
    }
    if (['DODGE', 'BLOCK', 'SHOELACE', 'TAUNT', 'BEAM', 'VAULT', 'SLIDE'].includes(this.state)) {
      if (this.state === 'BEAM' && this.beamCharge > 0 && this.stateTimer < 0.25) { this.fireBeam(opp); this.beamCharge = 0; }
      if (this.stateTimer <= 0) {
        if (this.state === 'VAULT') {
          this.facing = -(this.vaultDir || -this.facing);
          this.vaultTarget = null;
        }
        this.state = 'RUN'; this.stateTimer = 0; this.slipTimer = 0;
      }
      return;
    }
  }

  if (_isManual && ManualMode.handleFighterInput(this, opp, all, d, absDx, dy, grounded, nw, dt)) return;

  if (this.state === 'RUN' && grounded && this.slideCd <= 0 && this.aiEvasiveCd <= 0 && d >= 42 * this.scale && d <= 112 * this.scale
    && opp.state === 'ATTACK' && this.defenseReactionCd <= 0 && Math.random() < 0.08) {
    this.state = 'SLIDE'; this.stateTimer = 0.32; this.slideDir = Math.sign(dx) || this.facing;
    this.slideCd = 1.15; this.aiEvasiveCd = 3.0; this.defenseReactionCd = 0.65; return;
  }
  if (this.state === 'RUN' && grounded && this.vaultCd <= 0 && this.aiEvasiveCd <= 0 && d >= 42 * this.scale && d <= 135 * this.scale
    && Math.abs(opp.chest.y - this.chest.y) < 70 * this.scale && opp.state === 'ATTACK' && Math.random() < 0.12) {
    const dir = Math.sign(dx) || this.facing;
    const wallClearance = dir > 0 ? WALL_R - opp.hip.x : opp.hip.x - WALL_L;
    if (wallClearance >= 80) {
      this.state = 'VAULT'; this.stateTimer = 0.56; this.vaultDir = dir;
      this.vaultStartX = this.hip.x; this.vaultStartY = this.hip.y; this.vaultTarget = opp;
      this.vaultCd = 1.35; this.aiEvasiveCd = 3.0; return;
    }
  }
  if (this.state !== 'RUN') return;

  if (this.werewolfActive) {
    if (dy < -85 && grounded && this.jumpCooldown <= 0 && absDx < 360) this.jump(dx * 0.032, -14.5);
    if (this.cooldown <= 0 && absDx < 105 * this.scale && Math.abs(dy) < 95 * this.scale) {
      if (Math.random() < 0.36 && !opp.isDragonProxy && !opp.beingTkBy) {
        this.wolfMaulTarget = opp; this.wolfMaulTimer = 0.95; this.wolfMaulTick = 0.05;
        spawnPopup(opp.head.x, opp.head.y - 24, 'VỒ CẮN XÉ!', '#ef4444', 15); playSFX('howl'); return;
      }
      this.startAttack('wolfClaw'); return;
    }
    if (this.stuckTimer > 0.65 && grounded) { this.jump((Math.random() < 0.5 ? -1 : 1) * 9, -12); this.stuckTimer = 0; }
    return;
  }
  
  if (this.trySmartAIActions(opp, all, d, absDx, dy, grounded, nw)) return;

  // Phòng thủ chủ động
  if (this.personality !== 'reckless' && this.defenseReactionCd <= 0 && opp.state === 'ATTACK' && !opp.dead && !opp.isInvisible() && d < 155 * this.scale) {
    if (this.style === 'boxing' && this.aiEvasiveCd <= 0 && Math.random() < 0.09) {
      this.slipTimer = 0.35; this.state = 'DODGE'; this.stateTimer = 0.22; this.dodgeDir = -this.facing; this.aiEvasiveCd = 3.0; this.defenseReactionCd = 0.65;
      addV(this.head, -this.facing * 7, 3); spawnPopup(this.head.x, this.head.y - 20, 'SLIP!', '#bae6fd', 12); return;
    }
    if (this.isSkillReady('shoelace') && grounded && absDx < 125 && Math.abs(dy) < 55 && Math.random() < 0.08) {
      this.useSkillCost('shoelace'); this.state = 'SHOELACE'; this.stateTimer = 0.85; this.shoelaceTriggered = false;
      spawnPopup(this.head.x, this.head.y - 20, 'BUỘC DÂY...', '#fef08a', 11); return;
    }
    const blockChance = this.getWeapon().blockBonus ? 0.22 : (this.personality === 'cautious' ? 0.16 : 0.06);
    if (Math.random() < blockChance && this.posture > 20) { this.state = 'BLOCK'; this.stateTimer = rand(0.32, 0.58); this.guardActiveTime = 0; this.defenseReactionCd = 0.65; return; }
    const dodgeMult = this.personality === 'timid' || this.personality === 'hyper' ? 0.14 : 0.07;
    if (this.aiEvasiveCd <= 0 && Math.random() < (this.stat('dodgeRate') / 100) * dodgeMult) {
      this.state = 'DODGE'; this.dodgeDir = -this.facing; this.stateTimer = 0.28;
      this.aiEvasiveCd = 3.0; this.defenseReactionCd = 0.65;
      for (const n of this.nodes) addV(n, this.dodgeDir * 9.5, -5);
      spawnParts(this.hip.x, this.hip.y + 28 * this.scale, '#cbd5e1', 6, 4, 16, 3.5); return;
    }
  }

  if (this.personality === 'hyper' && grounded && this.jumpCooldown <= 0 && Math.random() < 0.028) this.jump(this.facing * 6, -11.5);

  if (nw !== 0 && !isWindmillMap && this.jumpCooldown <= 0 && this.skills.has('manSpider')) {
    this.state = 'WALL_CLIMB'; this.wallSide = nw;
    this.stateTimer = rand(0.35, 0.60);
    this.jumpCooldown = 1.2; return;
  }

  const w = this.getWeapon();
  if (w.throwable && this.throwCd <= 0 && d > 105 && d < 420 && Math.random() < 0.04 && this.canUse('rArm')) {
    const ang = Math.atan2(opp.head.y - this.rHand.y, opp.head.x - this.rHand.x) + (opp.isInvisible() ? rand(-0.6, 0.6) : 0);
    projectiles.push({ kind: 'slipper', x: this.rHand.x, y: this.rHand.y, vx: Math.cos(ang) * 16, vy: Math.sin(ang) * 16 - 2, owner: this, life: 2.2, color: '#fde047', r: 9, dmg: this.stat('damage') * 1.1, rot: 0 });
    this.throwCd = 1.6; playSFX('slipper'); spawnPopup(this.head.x, this.head.y - 20, 'PHÓNG DÉP!', '#fde047', 12); return;
  }

  // v13: Tụ ngắm Thánh Cung 0.65s rồi thả tên đuổi
  if (this.divineBowAimTimer > 0) {
    if (this.weaponId !== 'divineBow' || !this.canUse('rArm')) {
      this.divineBowAimTimer = 0; 
      this.divineBowAimTarget = null;
    } else {
      this.divineBowAimTimer -= dt;
      
      // [FIX]: Nếu mục tiêu đang ngắm đã chết trong lúc tụ lực, lập tức đổi sang kẻ địch còn sống
      if (!this.divineBowAimTarget || this.divineBowAimTarget.dead) {
        this.divineBowAimTarget = this.pickTarget(all);
      }

      if (this.divineBowAimTimer <= 0) {
        const finalTgt = (this.divineBowAimTarget && !this.divineBowAimTarget.dead) 
          ? this.divineBowAimTarget 
          : this.pickTarget(all);

        if (finalTgt && !finalTgt.dead) {
          this.fireRanged(finalTgt, 'divineBow');
        }
        this.divineBowAimTarget = null;
      }
      return;
    }
  }
  if (w.type === 'ranged' && this.weaponCd <= 0 && d < w.range && (w.id === 'nuke' || d > 42) && this.canUse('rArm')) {
    if (w.id === 'nuke' && !this.nukeUsed) { this.triggerNuke(); return; }
    if (w.id === 'divineBow') {
      this.divineBowAimTimer = 0.65;
      this.divineBowAimTarget = opp;
      spawnPopup(this.head.x, this.head.y - 24, 'NGẮM THÁNH TIỄN...', '#fef08a', 12);
      return;
    }
    this.fireRanged(opp, w.id); return;
  }

  const skillChance = (chaosMode ? 0.085 : 0.042) * (this.personality === 'hothead' ? 1.6 : 1);
  if (this.cooldown <= 0 && Math.random() < skillChance && this.tryCastSkill(opp, all, d, absDx, dy)) return;

  if (dy < -95 && grounded && this.jumpCooldown <= 0 && absDx < 360 && this.canUse('lLeg') && this.canUse('rLeg')) {
    this.jump(dx * 0.028, -13.5 * Math.max(0.55, Math.min(1.6, this.stat('speed') * 0.9)));
  }

  // v13: Fix bug meleeReach bị phình theo range vũ khí tầm xa
  const arVal = this.stat('attackRange');
  const extM = arVal < 0 ? clamp(1 + arVal / 42, 0.35, 1) : (1 + Math.min(1.6, arVal / 95));
  const minMelee = 44 * this.scale + (opp.scale || this.scale) * 16;
  const meleeBase = w.id === 'none' ? 76 * extM : 74 * extM + w.range * 0.78;
  const meleeReach = Math.max(minMelee, (w.type === 'ranged' ? 68 : meleeBase) * this.scale);
  const allowMelee = w.type !== 'ranged' || !this.canUse('rArm') || d < 72 * this.scale;
  if (allowMelee && this.cooldown <= 0 && absDx < meleeReach && Math.abs(opp.chest.y - this.chest.y) < 88 * this.scale) {
    if (!opp.isDragonProxy && !isGodLike(opp) && this.isSkillReady('groundPound') && opp.stun > 0.15 && opp.isGrounded() && Math.random() < 0.45) {
      this.useSkillCost('groundPound'); this.mountTarget = opp; this.mountTimer = 1.2; this.mountTick = 0.05;
      spawnPopup(opp.head.x, opp.head.y - 24, 'NGỒI ĐẤM!', '#fb7185', 14); return;
    }
    let mv = w.rapid ? 'jab' : this.pickStyleAttack();
    if ((mv === 'armlock' || mv === 'leglock') && opp.isDragonProxy) mv = 'jab';
    if ((mv === 'armlock' || mv === 'leglock') && !opp.isDragonProxy) {
      this.lockTarget = opp; this.lockPart = mv === 'armlock' ? (Math.random() < 0.5 ? 'lArm' : 'rArm') : (Math.random() < 0.5 ? 'lLeg' : 'rLeg');
      this.lockTimer = 0.95; this.lockTick = 0.08;
      spawnPopup(opp.head.x, opp.head.y - 24, mv === 'armlock' ? 'KHÓA TAY!' : 'KHÓA CHÂN!', '#fbbf24', 14); return;
    }
    if (mv === 'slip') { this.state = 'DODGE'; this.stateTimer = 0.24; this.dodgeDir = -this.facing; this.defenseReactionCd = 0.65; addV(this.head, -this.facing * 8, 2); spawnPopup(this.head.x, this.head.y - 20, 'SLIP!', '#bae6fd', 12); return; }
    if (['slap', 'headbutt', 'launchUpper'].includes(mv)) this.useSkillCost(mv);
    if (mv === 'trip' || mv === 'dropKick') this.useSkillCost('sweepDropKick');
    this.startAttack(mv);
    this.attackAimOff = clamp((opp.chest.y - this.chest.y) / Math.max(0.5, this.scale), -34, 34);
    return;
  }

  if (opp.isInvisible() && this.cooldown <= 0 && Math.random() < 0.02) { this.startAttack(this.pickStyleAttack()); return; }

  if (w.type !== 'ranged' && this.cooldown <= 0 && absDx >= meleeReach && absDx < 240 && Math.abs(dy) < 110 && this.isSkillReady('sweepDropKick') && Math.random() < 0.05 && this.canUse('lLeg') && this.canUse('rLeg')) {
    this.useSkillCost('sweepDropKick');
    const useTrip = Math.random() < 0.4;
    if (!useTrip) for (const n of this.nodes) addV(n, this.facing * 10, -7.8);
    this.startAttack(useTrip ? 'trip' : 'dropKick'); return;
  }
  if (this.stuckTimer > 0.65 && grounded && this.canUse('lLeg') && this.canUse('rLeg')) { this.jump((Math.random() < 0.5 ? -1 : 1) * 9, -12); this.stuckTimer = 0; }
};

Fighter.prototype.applyActiveRagdoll = function(all) {
  if (this.dead || this.freezeTimer > 0 || this.beingTkBy) return;
  const sm = clamp(1 / clamp(softness, 0.35, 2.2), 0.45, 2.0);
  const P = this.parts, s = this.scale, hx = this.hip.x, hy = this.hip.y, f = this.facing;
  const legM = Math.max(P.lLeg.shrunk ? 0.55 : 1, P.rLeg.shrunk ? 0.55 : 1);
  const grounded = this.isGrounded(), sy = Math.min(FLOOR, getSurf(hx, hy));
  const targets = Array.isArray(all) ? all : fighters;
  let target = this._cachedTarget;
  if (!target || target.dead || (!target.isDragonProxy && !targets.includes(target))
    || (target.isDragonProxy && (!target.dragonRef || target.dragonRef.dead))) {
    target = this.pickTarget(targets);
  }
  if (target && target.isDragonProxy && target.dragonRef) {
    const ref = target.dragonRef;
    target.hip.x = ref.x; target.hip.y = ref.y;
    target.chest.x = ref.x; target.chest.y = ref.y - 16;
    target.head.x = ref.headX; target.head.y = ref.headY;
    target.hp = ref.hp; target.dead = !!ref.dead;
  }
  const pickup = this._pickupTarget && droppedWeapons.includes(this._pickupTarget) ? this._pickupTarget : null;

  if (this.absoluteStunTimer > 0) return;
  if (koTimer <= 0 && !winnerText && Registry.runApplyRagdoll(this, all)) return;

  if (this.pinnedWallTimer > 0) {
    pullW(this.hip, this.pinnedWallX, this.pinnedWallY, 0.55, 0.35);
    pullRel(this.chest, this.hip, this.pinnedWallX, this.pinnedWallY - 32 * s, 0.42, 0.3, 0.35);
    pullRel(this.head, this.chest, this.pinnedWallX, this.pinnedWallY - 52 * s, 0.42, 0.3, 0.3);
    pullRel(this.lHand, this.chest, this.pinnedWallX - 24 * s, this.pinnedWallY - 22 * s, 0.35, 0.25, 0.2);
    pullRel(this.rHand, this.chest, this.pinnedWallX + 24 * s, this.pinnedWallY - 22 * s, 0.35, 0.25, 0.2);
    return;
  }

  if (this.inIronMaiden) {
    pullW(this.hip, this.inIronMaiden.x, this.inIronMaiden.y + 8 * s, 0.48, 0.3);
    pullRel(this.chest, this.hip, this.inIronMaiden.x, this.inIronMaiden.y - 22 * s, 0.38, 0.3, 0.3);
    pullRel(this.head, this.chest, this.inIronMaiden.x, this.inIronMaiden.y - 42 * s, 0.38, 0.3, 0.3);
    return;
  }

  if (this.inCocoon) {
    pullW(this.hip, this.inCocoon.x, this.inCocoon.y + 8 * s, 0.42, 0.25);
    pullRel(this.chest, this.hip, this.inCocoon.x, this.inCocoon.y - 16 * s, 0.32, 0.28, 0.3);
    pullRel(this.head, this.chest, this.inCocoon.x, this.inCocoon.y - 32 * s, 0.32, 0.28, 0.3);
    return;
  }

  if (this.webSnaredTimer > 0) {
    pullW(this.hip, this.webSnareX, this.webSnareY, 0.36, 0.24);
    pullRel(this.chest, this.hip, this.webSnareX, this.webSnareY + 28 * s, 0.24, 0.25, 0.3);
    pullRel(this.head, this.chest, this.webSnareX, this.webSnareY + 46 * s, 0.22, 0.25, 0.25);
    return;
  }

  if (focusCam && focusCam.type === 'domainIntro' && focusCam.fighter === this) {
    const p = 1 - focusCam.timer / focusCam.maxTimer;
    const targetY = p < 0.78 ? (H * 0.42 + Math.sin(simTime * 5) * 8) : (FLOOR - 58 * s);
    pullW(this.hip, W / 2, targetY, 0.24, 0.28);
    pullRel(this.chest, this.hip, W / 2, targetY - 34 * s, 0.3, 0.28, 0.4);
    pullRel(this.head, this.chest, W / 2, targetY - 56 * s, 0.3, 0.28, 0.3);
    pullRel(this.lHand, this.chest, W / 2 - 30 * s, targetY - (p > 0.35 ? 46 : 24) * s, 0.3, 0.25, 0.2);
    pullRel(this.rHand, this.chest, W / 2 + 30 * s, targetY - (p > 0.35 ? 46 : 24) * s, 0.3, 0.25, 0.2);
    return;
  }

  if (this.ridingDragon && !this.ridingDragon.dead) {
    const sad = this.ridingDragon.getSaddlePos(), df = this.ridingDragon.facing;
    for (const n of this.nodes) { n.ox = n.x; n.oy = n.y; }
    pullW(this.hip, sad.x, sad.y, 0.50, 0.32);
    pullRel(this.chest, this.hip, sad.x + f * 6 * s, sad.y - 32 * s, 0.30, 0.28, 0.4);
    pullRel(this.head, this.chest, this.chest.x + f * 3 * s, this.chest.y - 21 * s, 0.28, 0.28, 0.3);
    pullRel(this.lFoot, this.hip, sad.x - df * 12 * s, sad.y + 22 * s, 0.26, 0.25, 0.2);
    pullRel(this.rFoot, this.hip, sad.x + df * 12 * s, sad.y + 22 * s, 0.26, 0.25, 0.2);
    if (this.state === 'ATTACK') pullRel(this.rHand, this.chest, this.chest.x + f * 42 * s, this.chest.y - 6 * s, 0.34, 0.22, 0.2);
    else {
      pullRel(this.lHand, this.chest, sad.x + df * 16 * s, sad.y - 16 * s, 0.24, 0.24, 0.2);
      pullRel(this.rHand, this.chest, this.chest.x + f * 24 * s, this.chest.y + 2 * s, 0.24, 0.24, 0.2);
    }
    return;
  }

  if (this.spiderCeilMode && this.stun <= 0) {
    pullW(this.hip, clamp(hx + this.spiderCeilDir * 3.8, WALL_L + 36, WALL_R - 36), CEIL + 32 * s, 0.28, 0.26);
    pullRel(this.chest, this.hip, this.hip.x + this.spiderCeilDir * 14 * s, CEIL + 24 * s, 0.26, 0.25, 0.3);
    pullRel(this.head, this.chest, this.chest.x + this.spiderCeilDir * 14 * s, CEIL + 34 * s, 0.26, 0.25, 0.25);
    const cp = this.phase * 1.8;
    pullW(this.lHand, this.chest.x - 22 * s + Math.sin(cp) * 14 * s, CEIL + 4, 0.28, 0.24);
    pullW(this.rHand, this.chest.x + 22 * s - Math.sin(cp) * 14 * s, CEIL + 4, 0.28, 0.24);
    pullW(this.lFoot, this.hip.x - 16 * s - Math.sin(cp) * 14 * s, CEIL + 4, 0.28, 0.24);
    pullW(this.rFoot, this.hip.x + 16 * s + Math.sin(cp) * 14 * s, CEIL + 4, 0.28, 0.24);
    return;
  }

  if (this.bloodGodActive && (this.bloodGodSiphonTimer > 0 || this.bloodNeedleChargeTimer > 0)) {
    const ty = this.bloodGodSiphonTimer > 0 ? H * 0.42 + Math.sin(simTime * 3.2) * 14 : CEIL + 145 + Math.sin(simTime * 5) * 10;
    pullW(this.hip, this.bloodGodSiphonTimer > 0 ? W / 2 : clamp(hx, WALL_L + 120, WALL_R - 120), ty, 0.16, 0.28);
    pullRel(this.chest, this.hip, this.hip.x, this.hip.y - 34 * s, 0.26, 0.28, 0.4);
    pullRel(this.head, this.chest, this.chest.x, this.chest.y - 22 * s, 0.26, 0.28, 0.3);
    pullRel(this.lHand, this.chest, this.chest.x - 42 * s, this.chest.y - 18 * s + Math.sin(simTime * 6) * 8, 0.24, 0.25, 0.2);
    pullRel(this.rHand, this.chest, this.chest.x + 42 * s, this.chest.y - 18 * s + Math.cos(simTime * 6) * 8, 0.24, 0.25, 0.2);
    return;
  }

  // v13: Hư Không Thần luôn bay lơ lửng tự do trên không
  if (this.portalGodActive) {
  const oppP = target && !target.dead ? target : null;
  const cw = this.getWeapon();
  const isMelee = cw.type !== 'ranged' || !this.canUse('rArm');
  const keepDist = isMelee ? (this.cooldown <= 0 ? 58 * s : 125 * s) : 220;
  const gx = (focusCam && focusCam.type === 'portalSever' && focusCam.fighter === this)
    ? W / 2
    : (oppP ? clamp(oppP.hip.x - f * keepDist, WALL_L + 70, WALL_R - 70) : (W / 2 + Math.cos(simTime * 0.9) * 200));
  const gy = (focusCam && focusCam.type === 'portalSever' && focusCam.fighter === this)
    ? H * 0.36
    : (oppP && isMelee
      ? clamp(oppP.chest.y - 8 + Math.sin(simTime * 2.4 + this.id) * 18, CEIL + 90, FLOOR - 68)
      : (CEIL + 165 + Math.sin(simTime * 1.9 + this.id) * 45));
  pullW(this.hip, gx, gy, 0.18, 0.24);
  if (!['ATTACK', 'BEAM', 'DODGE', 'BLOCK', 'TAUNT'].includes(this.state) && this.divineBowAimTimer <= 0) {
    pullRel(this.chest, this.hip, hx, hy - 34 * s, 0.25, 0.28, 0.4);
    pullRel(this.head, this.chest, this.chest.x, this.chest.y - 22 * s, 0.25, 0.28, 0.3);
    pullRel(this.lHand, this.chest, this.chest.x - 34 * s, this.chest.y - 8 * s + Math.sin(simTime * 5) * 10, 0.22, 0.25, 0.2);
    pullRel(this.rHand, this.chest, this.chest.x + 34 * s, this.chest.y - 8 * s + Math.cos(simTime * 5) * 10, 0.22, 0.25, 0.2);
    return;
  }
}

  // v13: Chân Thần luôn bay trên trời tự do
  if (this.trueGodActive) {
    pullW(this.hip, this.trueGodHoverTarget.x, this.trueGodHoverTarget.y, 0.16, 0.25);
    pullRel(this.chest, this.hip, hx, hy - 34 * s, 0.25, 0.28, 0.4);
    pullRel(this.head, this.chest, this.chest.x, this.chest.y - 22 * s, 0.25, 0.28, 0.3);
    if (focusCam && focusCam.type === 'judgment' && focusCam.fighter === this) {
      const p = 1 - focusCam.timer / focusCam.maxTimer;
      pullRel(this.rHand, this.chest, this.chest.x + f * 18 * s, this.chest.y + (p < 0.5 ? -56 : 36) * s, 0.32, 0.25, 0.2);
      pullRel(this.lHand, this.chest, this.chest.x - f * 24 * s, this.chest.y - 6 * s, 0.24, 0.25, 0.2);
    } else {
      pullRel(this.lHand, this.chest, this.chest.x - 42 * s, this.chest.y - 16 * s + Math.sin(simTime * 5) * 10, 0.22, 0.25, 0.2);
      pullRel(this.rHand, this.chest, this.chest.x + 42 * s, this.chest.y - 16 * s + Math.cos(simTime * 5) * 10, 0.22, 0.25, 0.2);
    }
    return;
  }

  if (this.godActive) {
    pullW(this.hip, clamp(hx, WALL_L + 120, WALL_R - 120), CEIL + 155 + Math.sin(simTime * 2.4) * 18, 0.18, 0.25);
    pullRel(this.chest, this.hip, hx, hy - 34 * s, 0.25, 0.28, 0.4);
    pullRel(this.head, this.chest, this.chest.x, this.chest.y - 22 * s, 0.25, 0.28, 0.3);
    pullRel(this.lHand, this.chest, this.chest.x - 38 * s, this.chest.y - 14 * s + Math.sin(simTime * 6) * 12, 0.22, 0.25, 0.2);
    pullRel(this.rHand, this.chest, this.chest.x + 38 * s, this.chest.y - 14 * s + Math.cos(simTime * 6) * 12, 0.22, 0.25, 0.2);
    pullRel(this.lFoot, this.hip, hx - 12 * s, hy + 52 * s, 0.22, 0.24, 0.2);
    pullRel(this.rFoot, this.hip, hx + 14 * s, hy + 42 * s, 0.22, 0.24, 0.2);
    return;
  }

  if (this.demonKingActive) {
    const opp = target && !target.dead ? target : null;
    if (this.dkPhase === 'swoop' && opp) pullW(this.hip, opp.hip.x, opp.hip.y, 0.28, 0.18);
    else if (opp) pullW(this.hip, clamp(opp.hip.x - f * 170, WALL_L + 90, WALL_R - 90), CEIL + 165 + Math.sin(simTime * 4) * 18, 0.16, 0.24);
    else { this.state = 'IDLE'; pullW(this.hip, clamp(hx, WALL_L + 100, WALL_R - 100), CEIL + 190 + Math.sin(simTime * 3) * 14, 0.12, 0.24); }
    pullRel(this.chest, this.hip, hx + f * 10 * s, hy - 34 * s, 0.24, 0.26, 0.4);
    pullRel(this.head, this.chest, this.chest.x, this.chest.y - 22 * s, 0.24, 0.26, 0.3);
    pullRel(this.rHand, this.chest, this.chest.x + f * (this.dkPhase === 'swoop' ? 48 : 26) * s, this.chest.y + 4 * s, 0.3, 0.22, 0.2);
    return;
  }

  if (focusCam && focusCam.fighter === this) {
    if (focusCam.type === 'evilAbyss') {
      pullRel(this.chest, this.hip, hx, hy - 34 * s, 0.28, 0.28, 0.4);
      pullRel(this.head, this.chest, this.chest.x, this.chest.y - 22 * s, 0.28, 0.28, 0.3);
      pullRel(this.lHand, this.chest, this.chest.x - 32 * s, this.chest.y - 48 * s, 0.3, 0.25, 0.2);
      pullRel(this.rHand, this.chest, this.chest.x + 32 * s, this.chest.y - 48 * s, 0.3, 0.25, 0.2);
      return;
    }
    if (['ironmanIntro', 'kingIntro', 'dragonCall'].includes(focusCam.type)) {
      pullY(this.hip, sy - this.rFoot.r - (focusCam.type === 'kingIntro' ? 34 : 54.5) * s, 0.28, 0.34);
      pullRel(this.chest, this.hip, hx, hy - 34 * s, 0.25, 0.28, 0.5);
      pullRel(this.head, this.chest, this.chest.x, this.chest.y - 22 * s, 0.25, 0.28, 0.4);
      pullRel(this.lHand, this.chest, this.chest.x - 26 * s, this.chest.y + 10 * s, 0.2, 0.25, 0.2);
      pullRel(this.rHand, this.chest, focusCam.type === 'dragonCall' ? this.head.x + f * 10 * s : this.chest.x + 26 * s, focusCam.type === 'dragonCall' ? this.head.y + 4 * s : this.chest.y + 10 * s, 0.2, 0.25, 0.2);
      return;
    }
    if (['anime', 'demon', 'god', 'trueGod', 'evilGod', 'bloodGod', 'portalGod', 'demonKing', 'werewolf'].includes(focusCam.type)) {
      const t = 1 - focusCam.timer / focusCam.maxTimer;
      if (t < 0.28) pullY(this.hip, sy - 14 * s, 0.16, 0.25);
      else {
        const l = clamp((t - 0.28) / 0.62, 0, 1);
        pullY(this.hip, sy - (16 + 68 * l) * s, 0.18, 0.28);
        pullW(this.chest, hx + f * 16 * (1 - l) * s, hy - (12 + 22 * l) * s, 0.2, 0.28);
        pullW(this.head, this.chest.x + f * 5 * s, this.chest.y - 22 * s, 0.2, 0.28);
        pullW(this.rHand, hx + f * 26 * s, sy - 6, 0.24, 0.3);
      }
      return;
    }
    if (focusCam.type === 'chair') {
      pullW(this.hip, hx, sy - 30 * s, 0.22, 0.28);
      pullW(this.chest, hx - f * 6 * s, hy - 30 * s, 0.2, 0.26);
      pullW(this.head, this.chest.x, this.chest.y - 22 * s, 0.2, 0.26);
      pullW(this.rHand, this.head.x + f * 12 * s, this.head.y + 8 * s, 0.22, 0.26);
      pullW(this.lFoot, hx + f * 20 * s, sy - this.lFoot.r, 0.2, 0.25);
      pullW(this.rFoot, hx + f * 14 * s, sy - this.rFoot.r, 0.2, 0.25);
      return;
    }
    if (focusCam.type === 'lifeButton') {
      pullY(this.hip, sy - this.rFoot.r - 54.5 * s, 0.28, 0.34);
      pullRel(this.chest, this.hip, hx, hy - 34 * s, 0.25, 0.28, 0.5);
      pullRel(this.head, this.chest, this.chest.x, this.chest.y - 22 * s, 0.25, 0.28, 0.4);
      pullRel(this.rHand, this.chest, this.chest.x + f * 26 * s, this.chest.y - 2 * s, 0.28, 0.25, 0.2);
      return;
    }
  }

  if (this.mountTimer > 0 && this.mountTarget && !this.mountTarget.dead) {
    const t = this.mountTarget;
    const pAlt = Math.sin(simTime * 28);
    pullW(this.hip, t.chest.x - f * 8 * s, t.chest.y - 12 * s, 0.42, 0.26);
    pullRel(this.chest, this.hip, t.chest.x + f * 10 * s, t.chest.y - 38 * s, 0.32, 0.25, 0.35);
    pullRel(this.head, this.chest, t.head.x + f * 6 * s, this.chest.y - 20 * s, 0.3, 0.25, 0.25);
    pullRel(this.lFoot, this.hip, t.hip.x - 16 * s, sy - 6, 0.28, 0.24, 0.2);
    pullRel(this.rFoot, this.hip, t.hip.x + 16 * s, sy - 6, 0.28, 0.24, 0.2);
    pullRel(this.lHand, this.chest, t.head.x, pAlt > 0 ? t.head.y + 4 * s : this.chest.y - 28 * s, 0.38, 0.22, 0.2);
    pullRel(this.rHand, this.chest, t.head.x, pAlt <= 0 ? t.head.y + 4 * s : this.chest.y - 28 * s, 0.38, 0.22, 0.2);
    return;
  }

  if (this.eatTarget && this.eatTarget.dead && Math.abs(this.eatTarget.hip.x - hx) <= 56 * s) {
    const chew = Math.sin(simTime * 18) * 6 * s;
    pullY(this.hip, sy - 24 * s, 0.24, 0.30);
    pullRel(this.chest, this.hip, hx + f * 24 * s, sy - 20 * s, 0.24, 0.26, 0.35);
    pullRel(this.head, this.chest, this.eatTarget.hip.x, sy - 14 * s + chew, 0.24, 0.25, 0.25);
    pullRel(this.rHand, this.chest, this.eatTarget.chest.x, sy - 8 * s - chew * 0.5, 0.22, 0.24, 0.2);
    return;
  }

  if (this.state === 'IDLE') {
    if (!isGravityRoom) pullY(this.hip, sy - this.rFoot.r - (55.5 * s + 3.5), 0.42, 0.34);
    pullRel(this.chest, this.hip, hx, hy - 34 * s + Math.sin(simTime * 4) * 1.5, 0.26, 0.28, 0.25);
    pullRel(this.head, this.chest, this.chest.x, this.chest.y - 22 * s, 0.26, 0.28, 0.25);
    pullRel(this.lFoot, this.hip, hx - 5 * s, isGravityRoom ? hy + 46 * s : sy - this.lFoot.r, 0.24, 0.25, 0.1);
    pullRel(this.rFoot, this.hip, hx + 5 * s, isGravityRoom ? hy + 46 * s : sy - this.rFoot.r, 0.24, 0.25, 0.1);
    pullRel(this.lHand, this.chest, this.chest.x - 22 * s, this.chest.y - 24 * s + Math.sin(simTime * 9) * 8, 0.22, 0.24, 0.18);
    pullRel(this.rHand, this.chest, this.chest.x + 22 * s, this.chest.y - 24 * s - Math.sin(simTime * 9) * 8, 0.22, 0.24, 0.18);
    return;
  }


  if (musicBoxTimer > 0 && !isGodLike(this)) {
    const bt = Math.sin(simTime * 18 + this.id);
    pullRel(this.chest, this.hip, hx + bt * 11 * s, hy - 32 * s, 0.22, 0.25, 0.4);
    pullRel(this.head, this.chest, this.chest.x - bt * 5 * s, this.chest.y - 22 * s, 0.22, 0.25, 0.3);
    pullRel(this.lHand, this.chest, this.chest.x - 26 * s, this.chest.y - 24 * s + bt * 19 * s, 0.22, 0.24, 0.2);
    pullRel(this.rHand, this.chest, this.chest.x + 26 * s, this.chest.y - 24 * s - bt * 19 * s, 0.22, 0.24, 0.2);
    return;
  }

  if (this.sleepTimer > 0) {
    pullW(this.hip, hx, sy - 10 * s, 0.16, 0.25); pullW(this.chest, hx - f * 32 * s, sy - 10 * s, 0.16, 0.25); pullW(this.head, this.chest.x - f * 20 * s, sy - 12 * s, 0.16, 0.25); return;
  }
  if (this.cryTimer > 0) {
    pullW(this.hip, hx, sy - 16 * s, 0.18, 0.25); pullRel(this.chest, this.hip, hx + f * 6 * s, hy - 26 * s, 0.18, 0.25, 0.3);
    if (this.canUse('lArm')) pullRel(this.lHand, this.chest, this.head.x + f * 4 * s, this.head.y + 4 * s, 0.22, 0.25, 0.2);
    if (this.canUse('rArm')) pullRel(this.rHand, this.chest, this.head.x + f * 8 * s, this.head.y + 4 * s, 0.22, 0.25, 0.2);
    return;
  }
  if (this.netTimer > 0 || this.vineTimer > 0 || this.trappedBy) return;

  if (this.wallBreakStep > 0) {
    const side = (this.wallBreakStep <= 2) ? this.wallBreakSide : -this.wallBreakSide;
    if (this.wallBreakStep === 2 || this.wallBreakStep === 4) {
      const wx = side === -1 ? WALL_L + 4 : WALL_R - 4;
      pullRel(this.chest, this.hip, hx - side * 5 * s, hy - 32 * s, 0.28, 0.25, 0.2);
      pullRel(this.head, this.chest, this.chest.x - side * 8 * s, this.chest.y - 20 * s, 0.26, 0.25, 0.2);
      if (this.canUse('lArm')) pullW(this.lHand, wx, this.chest.y - 16 * s, 0.28, 0.25);
      if (this.canUse('rArm')) pullW(this.rHand, wx, this.chest.y + 4 * s, 0.28, 0.25);
      if (this.canUse('lLeg')) pullW(this.lFoot, wx, hy + 20 * s, 0.28, 0.25);
      if (this.canUse('rLeg')) pullW(this.rFoot, wx, hy + 30 * s, 0.28, 0.25);
    } else if (this.wallBreakStep === 6 && this.wallBreakTarget) {
      pullRel(this.chest, this.hip, hx + f * 6 * s, hy - 26 * s, 0.28, 0.25, 0.4);
      pullRel(this.head, this.chest, this.chest.x + f * 4 * s, this.chest.y - 20 * s, 0.26, 0.25, 0.3);
      if (this.canUse('rArm')) {
        pullRel(this.rElbow, this.chest, this.chest.x + f * 6 * s, this.chest.y + 18 * s, 0.35, 0.24, 0.2);
        pullRel(this.rHand, this.rElbow, this.rElbow.x, this.rElbow.y + 24 * s, 0.40, 0.24, 0.2);
      }
      if (this.canUse('lArm')) pullRel(this.lHand, this.chest, this.chest.x - f * 18 * s, this.chest.y - 14 * s, 0.26, 0.24, 0.2);
    } else {
      pullRel(this.chest, this.hip, hx + f * 12 * s, hy - 28 * s, 0.26, 0.25, 0.4);
      pullRel(this.head, this.chest, this.chest.x + f * 5 * s, this.chest.y - 20 * s, 0.24, 0.25, 0.3);
    }
    return;
  }
  if (this.stun > 0 || this.wolfMaulTimer > 0) {
    if (this.shockTimer > 0) for (const n of this.nodes) { n.x += rand(-2.2, 2.2); n.y += rand(-2.2, 2.2); }
    return;
  }

  const opp = target && !target.dead ? target : null;
  const bothLegsOff = !this.canUse('lLeg') && !this.canUse('rLeg');
  const oneLegOff = (this.canUse('lLeg') ? 0 : 1) + (this.canUse('rLeg') ? 0 : 1) === 1;

  if (bothLegsOff && grounded && !isGravityRoom) {
    pullY(this.hip, sy - 14 * s, 0.22 * sm, 0.3);
    pullRel(this.chest, this.hip, hx + f * 28 * s, sy - 18 * s, 0.2 * sm, 0.25, 0.4);
    pullRel(this.head, this.chest, this.chest.x + f * 18 * s, sy - 24 * s, 0.2 * sm, 0.25, 0.3);
    if (opp) {
      const md = this.commitMode === 'RETREAT' ? -f : f, cp = this.phase * 1.5;
      if (this.commitMode !== 'HOLD') addV(this.hip, md * 0.48 * Math.max(0.5, this.baseStats.speed), 0);
      if (this.canUse('lArm')) pullRel(this.lHand, this.chest, this.chest.x + f * (18 + Math.sin(cp) * 18) * s, sy - 6, 0.22 * sm, 0.24, 0.2);
      if (this.canUse('rArm')) pullRel(this.rHand, this.chest, this.chest.x + f * (18 + Math.sin(cp + Math.PI) * 18) * s, sy - 6, 0.22 * sm, 0.24, 0.2);
    }
    return;
  }

  if (grounded && !isGravityRoom && !this.isHovering && !this.isJetpackFlying && !(this.evilActive && this.evilLiftTimer > 0) && !['WALL_CLIMB', 'ATTACK', 'DODGE', 'SHOELACE', 'VAULT', 'SLIDE'].includes(this.state) && this.auraFarmTimer <= 0) {
    const landingDip = (this.landSquatTimer || 0) > 0 ? Math.sin(Math.PI * 0.5 * (this.landSquatTimer / 0.16)) * 8 * s : 0;
    const crouch = (this.state === 'BLOCK' ? 3 * s : 0) + landingDip + (this.werewolfActive ? 5 * s : 0) + (oneLegOff ? Math.abs(Math.sin(this.phase)) * 12 * s : 0);
    const kHip = clamp(0.28 * sm, 0.16, 0.36);
    const gCur = lowGravity ? 0.22 : 0.56;
    const gravComp = clamp((gCur * 2.0) / kHip, 0, 9.5 * s);
    const legStandScale = (P.lLeg.shrunk && P.rLeg.shrunk) ? 0.55 : ((P.lLeg.shrunk || P.rLeg.shrunk) ? 0.78 : 1);
    const standH = (53.6 * legStandScale) * s + gravComp;
    pullY(this.hip, sy - this.rFoot.r - standH + crouch, kHip, 0.30);
  }

  if (this.state === 'SHOELACE') {
    if (grounded) pullY(this.hip, sy - 26 * s, 0.22 * sm, 0.3);
    pullRel(this.chest, this.hip, hx + f * 24 * s, hy - 14 * s, 0.2 * sm, 0.24, 0.3);
    pullRel(this.head, this.chest, this.chest.x + f * 14 * s, this.chest.y - 6 * s, 0.2 * sm, 0.24, 0.25);
    if (this.canUse('rArm')) pullRel(this.rHand, this.chest, hx + f * 16 * s, sy - 6, 0.22 * sm, 0.24, 0.2);
    if (this.canUse('lArm')) pullRel(this.lHand, this.chest, hx + f * 8 * s, sy - 6, 0.22 * sm, 0.24, 0.2);
    return;
  }

  if (this.state === 'SLIDE') {
    const dir = this.slideDir || f, p = clamp(1 - this.stateTimer / 0.32, 0, 1);
    pullW(this.hip, hx + dir * 16 * s, sy - 5 * s, 0.42, 0.24);
    pullRel(this.chest, this.hip, hx + dir * 18 * s, hy - 16 * s, 0.36, 0.24, 0.3);
    pullRel(this.head, this.chest, this.chest.x + dir * 10 * s, this.chest.y - 12 * s, 0.32, 0.24, 0.25);
    pullW(this.lKnee, hx - dir * (8 - p * 3) * s, sy - 3 * s, 0.35, 0.22);
    pullW(this.rKnee, hx + dir * 12 * s, sy - 4 * s, 0.35, 0.22);
    pullW(this.lFoot, hx - dir * 18 * s, sy - 2 * s, 0.38, 0.22);
    pullW(this.rFoot, hx + dir * 35 * s, sy - 2 * s, 0.42, 0.2);
    if (this.canUse('lArm')) pullW(this.lHand, this.chest.x - dir * 10 * s, this.chest.y - 2 * s, 0.34, 0.22);
    if (this.canUse('rArm')) pullW(this.rHand, this.chest.x + dir * 18 * s, this.chest.y + 4 * s, 0.36, 0.22);
    addV(this.hip, dir * 2.8, 0);
    return;
  }

  if (this.state === 'VAULT') {
    const p = clamp(1 - this.stateTimer / 0.56, 0, 1), dir = this.vaultDir || f;
    const foe = this.vaultTarget && !this.vaultTarget.dead ? this.vaultTarget : null;
    const startX = this.vaultStartX === undefined ? hx : this.vaultStartX;
    const startY = this.vaultStartY === undefined ? hy : this.vaultStartY;
    const endX = foe ? foe.hip.x + dir * 62 * s : startX + dir * 110 * s;
    const arc = Math.sin(Math.PI * p) * 38 * s;
    pullW(this.hip, startX + (endX - startX) * p, startY - arc, 0.42, 0.2);
    pullRel(this.chest, this.hip, this.hip.x + dir * 5 * s, this.hip.y - (p < 0.25 ? 23 : 29) * s, 0.4, 0.22, 0.35);
    pullRel(this.head, this.chest, this.chest.x + dir * 4 * s, this.chest.y - 20 * s, 0.36, 0.22, 0.28);
    if (foe && p < 0.22) {
      pullW(this.lHand, foe.chest.x - dir * 10 * s, foe.chest.y - 2 * s, 0.42, 0.2);
      pullW(this.rHand, foe.chest.x + dir * 10 * s, foe.chest.y - 2 * s, 0.42, 0.2);
    } else {
      pullRel(this.lHand, this.chest, this.chest.x - dir * 8 * s, this.chest.y + 4 * s, 0.4, 0.22, 0.2);
      pullRel(this.rHand, this.chest, this.chest.x + dir * 8 * s, this.chest.y + 4 * s, 0.4, 0.22, 0.2);
    }
    const tuck = Math.sin(Math.PI * Math.min(1, p * 1.6));
    pullRel(this.lKnee, this.hip, this.hip.x - dir * 8 * s, this.hip.y + (18 - tuck * 10) * s, 0.38, 0.22, 0.2);
    pullRel(this.rKnee, this.hip, this.hip.x + dir * 8 * s, this.hip.y + (18 - tuck * 10) * s, 0.38, 0.22, 0.2);
    pullRel(this.lFoot, this.hip, this.hip.x - dir * (12 + tuck * 5) * s, this.hip.y + (34 - tuck * 13) * s, 0.4, 0.22, 0.2);
    pullRel(this.rFoot, this.hip, this.hip.x + dir * (12 + tuck * 5) * s, this.hip.y + (34 - tuck * 13) * s, 0.4, 0.22, 0.2);
    return;
  }

  if (this.state === 'WALL_CLIMB') {
    const wallX = this.wallSide === -1 ? WALL_L + 18 * s : WALL_R - 18 * s;
    const cs = -6.2 * Math.max(0.5, this.stat('speed'));
    pullW(this.hip, wallX, clamp(hy + cs, CEIL + 90 * s, FLOOR - 45 * s), 0.24, 0.28);
    pullRel(this.chest, this.hip, wallX - this.wallSide * 5 * s, hy - 33 * s, 0.22, 0.25, 0.2);
    pullRel(this.head, this.chest, this.chest.x - this.wallSide * 8 * s, this.chest.y - 21 * s, 0.22, 0.25, 0.15);
    const cp = this.phase * 1.9, wx = this.wallSide === -1 ? WALL_L + 5 : WALL_R - 5;
    if (this.canUse('lArm')) pullW(this.lHand, wx, this.chest.y - 16 * s + Math.sin(cp) * 16 * s, 0.2, 0.25);
    if (this.canUse('rArm')) pullW(this.rHand, wx, this.chest.y - 16 * s + Math.sin(cp + Math.PI) * 16 * s, 0.2, 0.25);
    if (this.canUse('lLeg')) pullW(this.lFoot, wx, this.hip.y + 22 * s + Math.sin(cp + Math.PI) * 16 * s, 0.2, 0.25);
    if (this.canUse('rLeg')) pullW(this.rFoot, wx, this.hip.y + 22 * s + Math.sin(cp) * 16 * s, 0.2, 0.25);
    return;
  }
  
  if (this.defyParryTimer > 0 && this.canUse('rArm')) {
    pullRel(this.chest, this.hip, hx + f * 8 * s, hy - 33 * s, 0.28, 0.25, 0.4);
    pullRel(this.rHand, this.chest, this.chest.x + f * 44 * s, this.chest.y - 24 * s, 0.42, 0.24, 0.2);
    return;
  }
  
  if (this.divineBowAimTimer > 0 && this.divineBowAimTarget && this.weaponId === 'divineBow' && this.canUse('rArm')) {
    const a = Math.atan2(this.divineBowAimTarget.chest.y - this.chest.y, this.divineBowAimTarget.chest.x - this.chest.x);
    this.facing = this.divineBowAimTarget.hip.x >= hx ? 1 : -1;
    pullRel(this.chest, this.hip, hx, hy - 34 * s, 0.26, 0.28, 0.45);
    pullRel(this.head, this.chest, this.chest.x, this.chest.y - 22 * s, 0.26, 0.28, 0.4);
    pullRel(this.rHand, this.chest, this.chest.x + Math.cos(a) * 38 * s, this.chest.y + Math.sin(a) * 38 * s, 0.36, 0.24, 0.2);
    return;
  }
  
  const k = Math.min(0.20, 0.16 * sm), runSp = this.stat('speed');
  if (this.auraFarmTimer > 0 && !this.auraWalkToWall) {
    const ws = this.auraWallSide || -1;
    const wx = ws === -1 ? WALL_L + 2 : WALL_R - 2;
    pullY(this.hip, sy - this.rFoot.r - 52 * s, 0.30, 0.30);
    pullW(this.hip, wx - ws * 13 * s, this.hip.y, 0.28, 0.25);
    pullRel(this.chest, this.hip, wx - ws * 5 * s, hy - 33 * s, 0.26, 0.26, 0.35);
    pullRel(this.head, this.chest, this.chest.x - ws * 7 * s, this.chest.y - 20 * s, 0.24, 0.25, 0.3);
    if (this.canUse('lLeg')) pullRel(this.lFoot, this.hip, hx - ws * 14 * s, sy - this.lFoot.r, 0.26, 0.24, 0.15);
    if (this.canUse('rLeg')) {
      pullRel(this.rKnee, this.hip, hx - ws * 14 * s, hy + 20 * s, 0.26, 0.24, 0.15);
      pullW(this.rFoot, wx - ws * 4 * s, hy + 34 * s, 0.30, 0.24);
    }
    if (this.canUse('lArm')) pullRel(this.lHand, this.chest, hx - ws * 4 * s, hy - 4 * s, 0.24, 0.22, 0.12);
    if (this.canUse('rArm')) pullRel(this.rHand, this.chest, hx - ws * 6 * s, hy - 6 * s, 0.24, 0.22, 0.12);
    return;
  }
  if (this.chargeTimer > 0) {
    pullRel(this.chest, this.hip, hx - f * 6 * s, hy - 33 * s, k * 1.3, 0.25, 0.5);
    pullRel(this.head, this.chest, this.chest.x + f * 4 * s, this.chest.y - 21 * s, k * 1.2, 0.24, 0.35);
    pullRel(this.rHand, this.chest, this.chest.x - f * 20 * s, this.chest.y - 6 * s, k * 1.5, 0.24, 0.2);
    return;
  }

  const lArmOk = this.canUse('lArm') && (this.hasMech('lArm') || P.lArm.paralyze <= 0);
  const rArmOk = this.canUse('rArm') && (this.hasMech('rArm') || P.rArm.paralyze <= 0);

  const arVal = this.stat('attackRange');
  const extM = arVal < 0 ? clamp(1 + arVal / 42, 0.35, 1) : (1 + Math.min(1.6, arVal / 95));
  const boneExt = (this.state === 'ATTACK' && extM > 1) ? extM : 1;
  const P_m = k => P[k].shrunk ? 0.55 : 1;
  const atkUseR = this.canUse('rArm');
  const isLegAtk = this.state === 'ATTACK' && ['kick', 'spinKick', 'dropKick', 'trip'].includes(this.attackType);
  const atkUseRF = this.canUse('rLeg');
  this.links[2][2] = 22 * s * P_m('lArm') * (this.state === 'ATTACK' && !isLegAtk && !atkUseR ? boneExt : 1);
  this.links[3][2] = 22 * s * P_m('lArm') * (this.state === 'ATTACK' && !isLegAtk && !atkUseR ? boneExt : 1);
  const gExt = this.giantLimbTimer > 0 ? 1.32 : 1;
  this.links[4][2] = 22 * s * P_m('rArm') * gExt * (this.state === 'ATTACK' && !isLegAtk && atkUseR ? boneExt : 1);
  this.links[5][2] = 22 * s * P_m('rArm') * gExt * (this.state === 'ATTACK' && !isLegAtk && atkUseR ? boneExt : 1);
  this.links[6][2] = 28 * s * P_m('lLeg') * gExt * (isLegAtk && !atkUseRF ? boneExt : 1);
  this.links[7][2] = 28 * s * P_m('lLeg') * gExt * (isLegAtk && !atkUseRF ? boneExt : 1);
  this.links[8][2] = 28 * s * P_m('rLeg') * gExt * (isLegAtk && atkUseRF ? boneExt : 1);
  this.links[9][2] = 28 * s * P_m('rLeg') * gExt * (isLegAtk && atkUseRF ? boneExt : 1);

  if (this.state === 'RUN') {
    if (pickup) {
      const pickupDx = pickup.x - hx;
      if (Math.abs(pickupDx) > 24 * s) addV(this.hip, Math.sign(pickupDx) * (grounded ? 1.8 : 0.7), 0);
    } else if (opp) {
      if (isGravityRoom) {
        const dx = opp.hip.x - hx, dy = opp.hip.y - hy, dd = Math.hypot(dx, dy) || 1;
        if (this.commitMode !== 'HOLD' && (this.commitMode === 'RETREAT' || dd > 46 * s)) {
          const dir = this.commitMode === 'RETREAT' ? -1 : 1;
          const thrust = 0.52 * Math.min(4.0, runSp);
          addV(this.hip, (dx / dd) * thrust * dir, (dy / dd) * thrust * dir + Math.sin(simTime * 3 + this.id) * 0.08);
        }
      } else {
        const oppDx = Math.abs(opp.hip.x - hx), md = this.commitMode === 'RETREAT' ? -f : f;
        if (this.commitMode !== 'HOLD' && (this.commitMode === 'RETREAT' || oppDx > Math.max(22, 38 * s))) {
          const sp = Math.min(4.5, runSp);
          addV(this.hip, md * (grounded ? 1.05 : 0.45) * sp, 0);
          if (grounded && !oneLegOff) addV(this.chest, md * 0.26 * sp, 0);
        }
        if (oneLegOff && grounded && this.commitMode !== 'HOLD' && Math.sin(this.phase) > 0.85 && oppDx > Math.max(22, 38 * s)) addV(this.hip, md * 2.5, -5.2);
      }
    }
    const mvThresh = Math.max(0.22, 0.9 * Math.min(1, s) * Math.min(1, runSp));
    const mv = Math.abs(this.hip.x - this.hip.ox) > mvThresh, p = this.phase * (mv ? 1.15 : 0.35);
    const recovery = this.getupTimer > 0 ? clamp(1 - this.getupTimer / 0.38, 0, 1) : 1;
    const lean = this.werewolfActive ? 14 : (this.isJetpackFlying || isGravityRoom ? 12 : (mv ? 6 : 2.5));
    const torsoM = P.torso.shrunk ? 0.55 : 1, headM = P.head.shrunk ? 0.55 : 1;
    pullRel(this.chest, this.hip, hx + f * lean * s, hy - (this.werewolfActive ? 30 : (22 + 12 * recovery)) * s * torsoM, k * 1.05, 0.22, 0.16);
    pullRel(this.head, this.chest, this.chest.x + f * (this.werewolfActive ? 8 : (mv ? 2.5 : 1)) * s, this.chest.y - (14 + 8 * recovery) * s * headM, k * 0.98, 0.22, 0.16);
    const str = grounded && mv ? Math.min(20 * s, Math.abs(this.hip.x - this.hip.ox) * 3.1 + 6 * s) : 3.5 * s;
    const lf = grounded && mv ? 7.5 * s : 0;
    const footY = (grounded && !isGravityRoom) ? (sy - this.lFoot.r) : (hy + 46 * s * legM);
    if (this.canUse('lLeg')) pullRel(this.lFoot, this.hip, hx + Math.sin(p) * str, footY - Math.max(0, Math.cos(p)) * lf, k * 0.85, 0.20, 0.08);
    if (this.canUse('rLeg')) pullRel(this.rFoot, this.hip, hx + Math.sin(p + Math.PI) * str, footY - Math.max(0, Math.cos(p + Math.PI)) * lf, k * 0.85, 0.20, 0.08);
    const sw = Math.sin(p) * 4 * s;
    let leftX = this.chest.x + f * 20 * s + sw, leftY = this.chest.y - (this.werewolfActive ? -6 : 4) * s;
    let rightX = this.chest.x + f * 28 * s - sw, rightY = this.chest.y + (this.werewolfActive ? 10 : 4) * s;
    if (this.style === 'boxing') { leftX = this.chest.x + f * 18 * s + sw; leftY = this.chest.y - 13 * s; rightX = this.chest.x + f * 15 * s - sw; rightY = this.chest.y - 16 * s; }
    else if (this.style === 'karate') { leftX = this.chest.x + f * 29 * s + sw; leftY = this.chest.y - 4 * s; rightX = this.chest.x - f * 8 * s - sw; rightY = this.chest.y - 10 * s; }
    else if (this.style === 'taekwondo') { leftX = this.chest.x - f * 14 * s + sw; leftY = this.chest.y - 8 * s; rightX = this.chest.x + f * 22 * s - sw; rightY = this.chest.y - 2 * s; }
    else if (this.style === 'sumo') { leftX = this.chest.x - f * 20 * s + sw; leftY = this.chest.y + 5 * s; rightX = this.chest.x + f * 24 * s - sw; rightY = this.chest.y + 5 * s; }
    else if (this.style === 'capoeira') { leftX = this.chest.x - f * 14 * s + sw; leftY = this.chest.y - 2 * s; rightX = this.chest.x + f * 18 * s - sw; rightY = this.chest.y - 10 * s; }
    else if (this.style === 'jujutsu') { leftX = this.chest.x + f * 20 * s + sw; leftY = this.chest.y - 15 * s; rightX = this.chest.x + f * 10 * s - sw; rightY = this.chest.y + 2 * s; }
    else if (this.style === 'muaythai') { leftX = this.chest.x + f * 18 * s + sw; leftY = this.chest.y - 10 * s; rightX = this.chest.x + f * 27 * s - sw; rightY = this.chest.y - 8 * s; }
    else if (this.style === 'wingchun') { leftX = this.chest.x + f * 14 * s + sw; leftY = this.chest.y - 7 * s; rightX = this.chest.x + f * 22 * s - sw; rightY = this.chest.y - 1 * s; }
    else if (this.style === 'drunken') { leftX = this.chest.x - f * 8 * s + sw; leftY = this.chest.y + 8 * s; rightX = this.chest.x + f * 23 * s - sw; rightY = this.chest.y - 13 * s; }
    else if (this.style === 'wrestling') { leftX = this.chest.x + f * 24 * s + sw; leftY = this.chest.y + 2 * s; rightX = this.chest.x + f * 31 * s - sw; rightY = this.chest.y + 7 * s; }
    else if (this.style === 'baji') { leftX = this.chest.x + f * 25 * s + sw; leftY = this.chest.y - 4 * s; rightX = this.chest.x - f * 6 * s - sw; rightY = this.chest.y - 10 * s; }
    else if (this.style === 'ninjutsu') { leftX = this.chest.x - f * 10 * s + sw; leftY = this.chest.y - 9 * s; rightX = this.chest.x + f * 25 * s - sw; rightY = this.chest.y - 14 * s; }
    if (recovery < 1) { leftY += (1 - recovery) * 5 * s; rightY += (1 - recovery) * 5 * s; }
    if (lArmOk) {
      pullRel(this.lHand, this.chest, leftX, leftY, k * 0.72, 0.20, 0.10);
      pullRel(this.lElbow, this.chest, (this.chest.x + leftX) * 0.5 - f * 3 * s, Math.max(this.chest.y, leftY) + 10 * s, k * 0.35, 0.18, 0.05);
    }
    if (rArmOk) {
      pullRel(this.rHand, this.chest, rightX, rightY, k * 0.72, 0.20, 0.10);
      pullRel(this.rElbow, this.chest, (this.chest.x + rightX) * 0.5 - f * 3 * s, Math.max(this.chest.y, rightY) + 10 * s, k * 0.35, 0.18, 0.05);
    }
  } else if (this.state === 'BLOCK') {
    pullRel(this.chest, this.hip, hx - f * 4 * s, hy - 33 * s, k * 1.25, 0.26, 0.55);
    pullRel(this.head, this.chest, this.chest.x - f * 2 * s, this.chest.y - 20 * s, k * 1.15, 0.25, 0.45);
    if (lArmOk) pullRel(this.lHand, this.chest, this.chest.x + f * 24 * s, this.chest.y - 16 * s, k * 1.4, 0.28, 0.25);
    if (rArmOk) pullRel(this.rHand, this.chest, this.chest.x + f * 28 * s, this.chest.y - 4 * s, k * 1.5, 0.28, 0.25);
    if (this.canUse('lLeg')) pullRel(this.lFoot, this.hip, hx - f * 15 * s, hy + 53 * s, k, 0.24, 0.35);
    if (this.canUse('rLeg')) pullRel(this.rFoot, this.hip, hx + f * 15 * s, hy + 53 * s, k, 0.24, 0.35);
  } else if (this.state === 'DODGE') {
    if (this.slipTimer > 0) {
      pullRel(this.chest, this.hip, hx - f * 8 * s, hy - 28 * s, k * 1.3, 0.24, 0.35);
      pullRel(this.head, this.chest, this.chest.x - f * 12 * s, this.chest.y - 16 * s, k * 1.4, 0.25, 0.3);
      if (this.canUse('lArm')) pullRel(this.lHand, this.chest, this.chest.x - f * 5 * s, this.chest.y + 5 * s, k, 0.22, 0.2);
      if (this.canUse('rArm')) pullRel(this.rHand, this.chest, this.chest.x + f * 7 * s, this.chest.y + 5 * s, k, 0.22, 0.2);
    }
    else {
      const t = clamp(1 - this.stateTimer / 0.3, 0, 1), a = (this.dodgeDir || 1) * t * Math.PI * 2;
      const point = (x, y) => ({ x: hx + (x * Math.cos(a) - y * Math.sin(a)) * s, y: hy + (x * Math.sin(a) + y * Math.cos(a)) * s });
      const chest = point(0, -25), head = point(0, -45);
      pullW(this.chest, chest.x, chest.y, k * 1.15, 0.22);
      pullW(this.head, head.x, head.y, k * 1.1, 0.22);
      if (this.canUse('lArm')) {
        const elbow = point(-9, -17), hand = point(-5, -7);
        pullW(this.lElbow, elbow.x, elbow.y, k, 0.2); pullW(this.lHand, hand.x, hand.y, k, 0.2);
      }
      if (this.canUse('rArm')) {
        const elbow = point(9, -17), hand = point(5, -7);
        pullW(this.rElbow, elbow.x, elbow.y, k, 0.2); pullW(this.rHand, hand.x, hand.y, k, 0.2);
      }
      if (this.canUse('lLeg')) {
        const knee = point(-8, 8), foot = point(-4, 17);
        pullW(this.lKnee, knee.x, knee.y, k * 0.9, 0.2); pullW(this.lFoot, foot.x, foot.y, k * 0.9, 0.2);
      }
      if (this.canUse('rLeg')) {
        const knee = point(8, 8), foot = point(4, 17);
        pullW(this.rKnee, knee.x, knee.y, k * 0.9, 0.2); pullW(this.rFoot, foot.x, foot.y, k * 0.9, 0.2);
      }
    }
    this.afterimageTick++; if (this.afterimageTick % 3 === 0) this.pushAfterimage(0.32);
  } else if (this.state === 'TAUNT') {
    pullRel(this.chest, this.hip, hx - f * 4 * s, hy - 33 * s, k * 1.2, 0.25, 0.5);
    pullRel(this.head, this.chest, this.chest.x + f * 6 * s, this.chest.y - 21 * s, k * 1.2, 0.25, 0.4);
    if (rArmOk) pullRel(this.rHand, this.chest, this.chest.x + f * 38 * s, this.chest.y - 12 * s, k * 1.3, 0.25, 0.2);
    if (lArmOk) pullRel(this.lHand, this.chest, this.chest.x - f * 16 * s, this.chest.y + 8 * s, k, 0.22, 0.2);
  } else if (this.state === 'BEAM') {
    pullRel(this.chest, this.hip, hx + f * 6 * s, hy - 32 * s, k * 1.2, 0.25, 0.5);
    if (rArmOk) pullRel(this.rHand, this.chest, this.chest.x + f * 34 * s, this.chest.y - 2 * s, k * 1.3, 0.25, 0.2);
    if (lArmOk) pullRel(this.lHand, this.chest, this.chest.x + f * 30 * s, this.chest.y + 4 * s, k * 1.3, 0.25, 0.2);
    if (Math.random() < 0.65) spawnParts(this.rHand.x, this.rHand.y, this.accent, 2, 3.2, 12, 3);
  } else if (this.state === 'ATTACK') {
    const t = 1 - this.stateTimer / this.attackDur;
    this.afterimageTick++; if (this.isAttackActive() && this.afterimageTick % 3 === 0) this.pushAfterimage(0.28);
    const useR = this.canUse('rArm'), aH = useR ? this.rHand : this.lHand, offH = useR ? this.lHand : this.rHand;
    const aOk = useR ? rArmOk : lArmOk, offOk = useR ? lArmOk : rArmOk;
    const useRF = this.canUse('rLeg'), aF = useRF ? this.rFoot : this.lFoot, offF = useRF ? this.lFoot : this.rFoot;
    const punchExt = Math.max(0.72, extM);

    if (['jab', 'slap', 'chargedPunch', 'dkClaw', 'wolfClaw', 'bloodSpear', 'divinePierce'].includes(this.attackType)) {
      const heavyWindup = this.getWeapon().heavy && t < 0.24;
      const sw = heavyWindup ? -24 * Math.min(1, punchExt) : (t < 0.22 ? -14 * Math.min(1, punchExt) : (t < 0.7 ? 52 * punchExt : 16 * punchExt));
      pullRel(this.chest, this.hip, hx + f * 11 * s, hy - 33 * s, k * 1.2, 0.24, 0.5);
      pullRel(this.head, this.chest, this.chest.x + f * 5 * s, this.chest.y - 21 * s, k * 1.1, 0.24, 0.4);
      if (aOk) pullRel(aH, this.chest, this.chest.x + f * sw * s, this.chest.y + (heavyWindup ? -19 : (this.attackType === 'slap' ? -16 : -4 + this.attackAimOff)) * s, k * 1.65, 0.26, 0.25);
      if (offOk) pullRel(offH, this.chest, this.chest.x + f * 10 * s, this.chest.y - 12 * s, k * 0.9, 0.22, 0.15);
    } else if (this.attackType === 'uppercut' || this.attackType === 'launchUpper') {
      pullRel(this.chest, this.hip, hx + f * 7 * s, hy - 34 * s, k * 1.2, 0.24, 0.5);
      if (aOk) pullRel(aH, this.chest, this.chest.x + f * 24 * s * extM, this.chest.y + (t < 0.24 ? 18 * Math.min(1, extM) : -48 * extM) * s, k * 1.65, 0.26, 0.25);
    } else if (this.attackType === 'headbutt') {
      pullRel(this.chest, this.hip, hx + f * 24 * s, hy - 28 * s, k * 1.5, 0.24, 0.5);
      pullRel(this.head, this.chest, this.chest.x + f * 18 * s, this.chest.y - 10 * s, k * 1.65, 0.25, 0.35);
    } else if (this.attackType === 'trip') {
      pullRel(this.chest, this.hip, hx - f * 16 * s, hy - 22 * s, k * 1.2, 0.24, 0.45);
      pullRel(aF, this.hip, hx + f * 52 * s * extM, hy + 46 * s, k * 1.55, 0.26, 0.3);
      pullRel(offF, this.hip, hx - f * 10 * s, hy + 48 * s, k, 0.22, 0.3);
    } else if (this.attackType === 'spinKick') {
      const a = t * Math.PI * 2 * f, c = Math.cos(a), sn = Math.sin(a);
      pullRel(this.chest, this.hip, hx + sn * 10 * s, hy - c * 28 * s, k * 1.25, 0.22, 0.4);
      pullRel(this.head, this.chest, this.chest.x + sn * 8 * s, this.chest.y - c * 17 * s, k * 1.15, 0.22, 0.3);
      pullW(aF, hx + c * 34 * s, hy + sn * 27 * s, k * 1.55, 0.22);
      pullW(offF, hx - c * 18 * s, hy - sn * 15 * s + 42 * s, k * 0.95, 0.2);
      if (aOk) pullRel(aH, this.chest, this.chest.x - f * 14 * s, this.chest.y - 8 * s, k * 1.2, 0.22, 0.2);
      if (offOk) pullRel(offH, this.chest, this.chest.x + f * 24 * s, this.chest.y - 14 * s, k, 0.22, 0.2);
    } else if (this.attackType === 'kick') {
      pullRel(this.chest, this.hip, hx - f * 14 * s, hy - 31 * s, k * 1.2, 0.24, 0.45);
      pullRel(aF, this.hip, hx + f * (t < 0.24 ? -8 * Math.min(1, extM) : 52 * extM) * s, hy + (-14 + this.attackAimOff * 0.4) * s, k * 1.55, 0.26, 0.3);
      pullRel(offF, this.hip, hx - f * 8 * s, hy + 52 * s, k, 0.22, 0.3);
    } else if (this.attackType === 'dropKick') {
      pullRel(this.chest, this.hip, hx - f * 26 * s, hy - 8 * s, k * 1.25, 0.24, 0.45);
      pullRel(aF, this.hip, hx + f * 50 * s * extM, hy + 6 * s, k * 1.55, 0.26, 0.3);
      pullRel(offF, this.hip, hx + f * 36 * s, hy + 18 * s, k * 1.4, 0.24, 0.25);
    } else if (this.attackType === 'shoulderRam') {
      const leanFwd = t < 0.22 ? -10 : 26;
      pullRel(this.chest, this.hip, hx + f * leanFwd * s, hy - 30 * s, k * 1.45, 0.24, 0.30);
      pullRel(this.head, this.chest, this.chest.x + f * 6 * s, this.chest.y - 19 * s, k * 1.2, 0.22, 0.20);
      if (aOk) pullRel(aH, this.chest, this.chest.x + f * 6 * s, this.chest.y + 8 * s, k * 1.2, 0.22, 0.12);
      if (offOk) pullRel(offH, this.chest, this.chest.x - f * 14 * s, this.chest.y + 4 * s, k * 0.95, 0.20, 0.10);
      if (this.canUse('lLeg')) pullRel(this.lFoot, this.hip, hx - f * 18 * s, sy - this.lFoot.r, k * 1.0, 0.22, 0.10);
      if (this.canUse('rLeg')) pullRel(this.rFoot, this.hip, hx + f * 14 * s, sy - this.rFoot.r, k * 1.0, 0.22, 0.10);
    } else if (this.attackType === 'sumoPush') {
      const thrust = t < 0.22 ? -8 : (t < 0.72 ? 42 * punchExt : 16 * punchExt);
      pullRel(this.chest, this.hip, hx + f * 12 * s, hy - 31 * s, k * 1.3, 0.24, 0.28);
      pullRel(this.head, this.chest, this.chest.x + f * 4 * s, this.chest.y - 20 * s, k * 1.15, 0.22, 0.18);
      if (aOk) pullRel(aH, this.chest, this.chest.x + f * thrust * s, this.chest.y - 2 * s, k * 1.35, 0.22, 0.15);
      if (offOk) pullRel(offH, this.chest, this.chest.x + f * (thrust - 6) * s, this.chest.y + 5 * s, k * 1.25, 0.22, 0.15);
    } else if (this.attackType === 'obeseCrush') {
      pullRel(this.chest, this.hip, hx + f * 10 * s, hy - 26 * s, k * 1.2, 0.24, 0.45);
      if (grounded && t > 0.28) {
        spawnRing(hx, FLOOR, this.accent, 115, 6); spawnParts(hx, FLOOR - 4, this.accent, 16, 9, 24, 3.8); shake = Math.max(shake, 13);
        for (const o of (all || fighters)) if (o !== this && !o.dead && !Registry.isFriendly(this, o) && dist(hx, hy, o.hip.x, o.hip.y) < 130 * s) dealDamage(this, o, this.stat('damage') * 1.65, o.hip.x, o.hip.y, Math.sign(o.hip.x - hx) * 12, -8, true, 'hit', 'BẸP!', 'torso', true);
        this.state = 'RUN'; this.stateTimer = 0;
      }
    }
  }
};

Fighter.prototype.stepPhysics = function(grav) {
  if (this.freezeTimer > 0) {
    for (const n of this.nodes) {
      const vx = clamp((n.x - n.ox) * 0.86, -12, 12);
      const vy = clamp((n.y - n.oy) * 0.90, -14, 16);
      n.ox = n.x; n.oy = n.y;
      n.x += vx; n.y += vy + (isGravityRoom ? 0 : grav);
    }
    for (let i = 0; i < 7; i++) {
      for (const [a, b, l] of this.links) solveLink(a, b, l, 0.98);
      for (const n of this.nodes) resolveBox(n);
    }
    return;
  }

  if (!this.ridingDragon && !(this.spiderCeilMode && this.stun <= 0) && !this.inCocoon && !this.inIronMaiden && this.webSnaredTimer <= 0 && this.pinnedWallTimer <= 0) {
    for (const fn of fans) {
      if ((fn.fy < -0.5 && this.hip.x > fn.x && this.hip.x < fn.x + fn.w) || (Math.abs(fn.fx) > 0.3 && this.hip.y > fn.y && this.hip.y < fn.y + fn.h)) {
        for (const n of this.nodes) addV(n, fn.fx, fn.fy);
      }
    }
  }

  // v13: Bay lơ lửng không trọng lực cho Hư Không Thần, Chân Thần, Thần Nhập Xác & Huyết Thần tụ máu
  const effGrav = (Registry.isZeroGrav(this) || isGravityRoom || this.portalGodActive || this.trueGodActive || this.godActive || (this.bloodGodActive && (this.bloodGodSiphonTimer > 0 || this.bloodNeedleChargeTimer > 0)) || (this.wallBreakStep > 0 && this.freezeTimer <= 0 && this.netTimer <= 0 && this.vineTimer <= 0) || this.ridingDragon || (this.spiderCeilMode && this.stun <= 0) || this.inCocoon || this.inIronMaiden || this.webSnaredTimer > 0 || this.pinnedWallTimer > 0) ? 0 : grav;

  for (const n of this.nodes) {
    let vx = (n.x - n.ox) * (isGravityRoom ? 0.96 : 0.986), vy = (n.y - n.oy) * (isGravityRoom ? 0.96 : 0.986);
    const sp = Math.hypot(vx, vy);
    if (sp > 36) { vx = (vx / sp) * 36; vy = (vy / sp) * 36; }
    n.ox = n.x; n.oy = n.y; n.x += vx; n.y += vy + effGrav;
  }

  let mImp = 0, mAx = null, mN = null, lava = false;
  for (let i = 0; i < 7; i++) {
    for (const [a, b, l, st] of this.links) solveLink(a, b, l, st);
    if (!this.dead && this.stun <= 0 && this.state !== 'DODGE' && !this.spiderCeilMode) {
      if (this.canUse('lLeg')) kneeFwd(this.hip, this.lKnee, this.lFoot, this.facing);
      if (this.canUse('rLeg')) kneeFwd(this.hip, this.rKnee, this.rFoot, this.facing);
    }
    for (const n of this.nodes) {
      const r = resolveBox(n);
      if (r.lava) lava = true;
      if (r.imp > mImp) { mImp = r.imp; mAx = r.ax; mN = n; }
    }
  }

  if (isVoidMap && !this.dead && (this.hip.y > H + 55 || this.hip.x < -90 || this.hip.x > W + 90)) {
    this.dead = true; this.voidDead = true; this.unyieldingActive = false;
    this.godWaiting = false; this.trueGodWaiting = false; this.evilWaiting = false; this.bloodGodWaiting = false; this.portalGodWaiting = false;
    this.hp = 0; this.pixelHp = 0; this.blackBlood = 0; this.releaseAllLinks();
    playSFX('voidFall');
    spawnPopup(clamp(this.hip.x, 80, W - 80), H - 48, `${this.name.toUpperCase()} RƠI HƯ VÔ!`, '#c084fc', 19);
    checkWinner(); return;
  }

  if (lava && !this.dead && this.lavaCd <= 0 && !this.ridingDragon && koTimer <= 0 && !winnerText) {
    this.lavaCd = 0.55; if (!isGodLike(this)) this.burnTimer = 2;
    for (const n of this.nodes) {
      addV(n, rand(-3, 3), -8.5);
      if (n.y - n.oy < -8.5) n.oy = n.y + 8.5;
    }
    dealDamage(null, this, 14, this.hip.x, FLOOR - 6, 0, -6, false, 'flame', 'DUNG NHAM!', 'lLeg', false);
  }

  if (!this.dead && !isGodLike(this) && !this.ridingDragon && this.isGrounded() && koTimer <= 0 && !winnerText) {
    for (let i = hazards.length - 1; i >= 0; i--) {
      const h = hazards[i];
      if (Math.abs(this.hip.x - h.x) < (h.kind === 'banana' ? 24 : 38) && Math.abs(this.hip.y - h.y) < 75 * this.scale) {
        if (h.kind === 'firePuddle') {
          if (this.burnTimer < 1.2) { this.burnTimer = 2.0; this.burnOwner = h.owner || null; }
          if (this.lavaCd <= 0) { this.lavaCd = 0.45; dealDamage(h.owner || null, this, 4, this.hip.x, FLOOR - 6, 0, -2, false, 'flame', 'CHÁY!', 'lLeg', false, false, false, false, false, true); }
        } else if (this.stun <= 0 && this.hazardCd <= 0) {
          if (h.kind === 'glue' && this.burnTimer > 0) {
            h.kind = 'firePuddle'; h.life = 5.0; h.owner = this.burnOwner;
            playSFX('flame'); spawnPopup(h.x, h.y - 24, 'CHÁY KEO!', '#fb923c', 13);
          } else {
            this.hazardCd = 1.4; this.stun = 0.65; const d = Math.sign(this.hip.x - this.hip.ox) || this.facing;
            addV(this.head, d * 10, 8); addV(this.lFoot, -d * 9, -5); addV(this.rFoot, -d * 9, -5);
            spawnPopup(this.head.x, this.head.y - 24, h.kind === 'banana' ? 'TRƯỢT CHUỐI!' : 'TRƠN QUÁ!', h.kind === 'banana' ? '#fef08a' : '#a3e635', 14);
            playSFX('hit', 0.85); if (h.kind === 'banana') hazards.splice(i, 1);
          }
        }
        break;
      }
    }
  }

  if (!this.dead && !this.skills.has('manSpider') && this.stun > 0 && this.wallSplatCd <= 0 && mN && mImp > 14.5 && mAx === 'wall') {
    this.wallSplatCd = 0.45; addDecal(mN.x, mN.y, 'crack', 22);
    spawnSparks(mN.x, mN.y, this.hip.x < W / 2 ? 1 : -1, 0, '#e2e8f0', 12, 8);
    dealDamage(fighters.find(f => f.id === this.lastAttackerId) || null, this, Math.max(2, Math.round((mImp - 11) * 1.4)), mN.x, mN.y, 0, 0, false, 'hit', 'ĐẬP TƯỜNG!', 'torso', true);
  }

  const ax = this.head.x - this.facing * 7 * this.scale, ay = this.head.y - 2 * this.scale;
  this.scarf[0].x = ax; this.scarf[0].y = ay;
  for (let i = 1; i < this.scarf.length; i++) {
    const sc = this.scarf[i];
    const vx = clamp((sc.x - sc.ox) * 0.90, -14, 14), vy = clamp((sc.y - sc.oy) * 0.90, -14, 14);
    sc.ox = sc.x; sc.oy = sc.y;
    sc.x += vx + Math.sin(simTime * 8 + i * 0.8 + this.id) * 0.18 - this.facing * 0.65;
    sc.y += vy + effGrav * 0.42;
  }
  for (let it = 0; it < 3; it++) {
    for (let i = 0; i < this.scarf.length - 1; i++) {
      const a = this.scarf[i], b = this.scarf[i + 1];
      const dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy) || 1e-3, df = (d - 6.2 * this.scale) / d;
      if (i === 0) { b.x -= dx * df; b.y -= dy * df; }
      else { a.x += dx * df * 0.45; a.y += dy * df * 0.45; b.x -= dx * df * 0.55; b.y -= dy * df * 0.55; }
    }
  }

  const groundedNow = this.isGrounded();
  if (groundedNow && !this._groundedLastStep) this.landSquatTimer = Math.max(this.landSquatTimer || 0, 0.16);
  this._groundedLastStep = groundedNow;

  if (!this.trail) this.trail = { lHand: [], rHand: [], lFoot: [], rFoot: [] };
  for (const k of ['lHand', 'rHand', 'lFoot', 'rFoot']) { const arr = this.trail[k]; arr.push({ x: this[k].x, y: this[k].y }); if (arr.length > 9) arr.shift(); }
  this.displayHp += (this.hp - this.displayHp) * 0.12;
};

Dragon.prototype.update = function(dt, grav) {
  if (this.dead) return;
  this.displayHp += (this.hp - this.displayHp) * 0.12;
  this.hurtFlash = Math.max(0, this.hurtFlash - dt * 4);
  this.biteAnim = Math.max(0, this.biteAnim - dt * 3);
  this.wingGustAnim = Math.max(0, this.wingGustAnim - dt * 2.5);
  this.tentacleHoldTimer = Math.max(0, this.tentacleHoldTimer - dt);
  this.leapTimer = Math.max(0, this.leapTimer - dt);
  this.isWalking = false;

  if (isVoidMap && (this.y > H + 75 || this.x < -140 || this.x > W + 140) && this.phase !== 'entering') {
    this.dieNow(true); return;
  }

  if (this.tentacleHoldTimer > 0) {
    if (this.grabbedEnemy) { this.grabbedEnemy = null; this.grabTimer = 0; }
    this.wingPhase += dt * 11; this.headX = this.x + this.facing * 72; this.headY = this.y - 24 + Math.sin(simTime * 18) * 5;
    return;
  }

  if (this.phase === 'entering') {
    this.isWalking = true; this.walkPhase += dt * 7.5; this.wingPhase += dt * 4;
    const targetX = (!this.owner.dead) ? clamp(this.owner.hip.x, WALL_L + 140, WALL_R - 140) : W / 2;
    const dx = targetX - this.x; this.facing = dx >= 0 ? 1 : -1;
    this.x += this.facing * 5.6;
    this.y = isGravityRoom ? H * 0.45 : FLOOR - 90;
    this.headX = this.x + this.facing * 72; this.headY = this.y - 26;
    if (Math.abs(dx) < 88 || this.owner.dead) {
      if (!this.owner.dead) { this.owner.ridingDragon = this; this.owner.stun = 0; spawnPopup(this.owner.head.x, this.owner.head.y - 30, 'CƯỠI RỒNG ×2!', '#fef08a', 17); }
      this.phase = 'flying'; this.vy = -8; playSFX('roar'); shake = Math.max(shake, 14);
      spawnRing(this.x, this.y, this.elem === 'fire' ? '#fb923c' : '#7dd3fc', 160, 8);
    }
    return;
  }

  const opp = this.pickTarget();
  this.atkCd = Math.max(0, this.atkCd - dt);

  if (this.grabTimer > 0) {
    this.grabTimer -= dt; this.grabTick -= dt; const t = this.grabbedEnemy;
    if (!t || t.dead || t.isDragonProxy || isGodLike(t) || this.grabTimer <= 0) {
      if (t && !t.dead && !t.isDragonProxy && !isGodLike(t)) {
        const td = t.hip.x < W / 2 ? 1 : -1;
        for (const n of t.nodes) addV(n, td * 7, 24);
        spawnPopup(t.head.x, t.head.y - 26, 'NÉM XUỐNG ĐẤT!', this.elem === 'fire' ? '#fb923c' : '#7dd3fc', 16);
        dealDamage(this.owner, t, 28, t.chest.x, t.chest.y, 0, 18, true, 'explode', null, 'torso', true);
      }
      this.grabbedEnemy = null; this.grabTimer = 0;
    } else {
      const mp = this.getMouthPos();
      pullW(t.hip, mp.x, mp.y + 12, 0.45, 0.2); pullW(t.chest, mp.x, mp.y - 6, 0.35, 0.2);
      t.stun = Math.max(t.stun, 0.25);
      if (this.grabTick <= 0) { this.grabTick = 0.22; this.biteAnim = 0.6; dealDamage(this.owner, t, 14, mp.x, mp.y, 0, 0, true, 'hit', 'NGOẠM!', 'torso', true); }
      if (this.phase === 'flying') this.y += (CEIL + 160 - this.y) * 0.08;
    }
  }

  if (this.breathTimer > 0) {
    this.breathTimer -= dt; this.breathTick -= dt;
    const mp = this.getMouthPos(), tx = opp ? opp.chest.x : (this.x + this.facing * 260), ty = opp ? opp.chest.y : (FLOOR - 20);
    const baseA = Math.atan2(ty - mp.y, tx - mp.x);
    if (this.breathTick <= 0) {
      this.breathTick = 0.11;
      if (dragonBreaths.length < 22) {
        const a = baseA + rand(-0.22, 0.22), sp = rand(11, 16);
        dragonBreaths.push({ elem: this.elem, x: mp.x, y: mp.y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, owner: this.owner, dragon: this, life: 0.72, r: rand(15, 22), hitSet: new Set() });
      }
      if (Math.random() < 0.35) playSFX(this.elem === 'fire' ? 'flame' : 'dragonIce');
    }
  }

  if (this.phase === 'flying') {
    this.wingPhase += dt * 7.2;
    let goalX = clamp(this.x, WALL_L + 130, WALL_R - 130), goalY = CEIL + 175 + Math.sin(simTime * 2.2) * 26;
    if (opp) {
      this.facing = opp.hip.x >= this.x ? 1 : -1;
      const flyingOpp = !opp.isDragonProxy && this.isTargetFlying(opp);
      if (this.grabTimer <= 0) {
        goalX = clamp(opp.hip.x - this.facing * (flyingOpp ? 95 : 185), WALL_L + 120, WALL_R - 120);
        goalY = (flyingOpp || opp.isDragonProxy) ? clamp(opp.hip.y - 10, CEIL + 120, FLOOR - 160) : clamp(opp.hip.y - 175, CEIL + 135, FLOOR - 210);
      }
    }
    this.vx += (goalX - this.x) * 0.022; this.vy += (goalY - this.y) * 0.028;
    this.vx *= 0.88; this.vy *= 0.88;
    this.x += this.vx; this.y += this.vy;
    if (!isWindmillMap) this.x = clamp(this.x, WALL_L + 95, WALL_R - 95);
    this.y = clamp(this.y, CEIL + 105, FLOOR - 125);

    if (opp && this.atkCd <= 0 && this.grabTimer <= 0 && this.breathTimer <= 0) {
      const d = dist(this.x, this.y, opp.hip.x, opp.hip.y), oppFly = !opp.isDragonProxy && this.isTargetFlying(opp);
      if (!opp.isDragonProxy && !isGodLike(opp) && ((oppFly && d < 260) || (d < 220 && Math.random() < 0.42))) {
        this.atkCd = 2.6; this.x += (opp.hip.x - this.x) * 0.48; this.y += (opp.chest.y - this.y) * 0.48;
        this.grabbedEnemy = opp; this.grabTimer = oppFly ? 0.95 : 1.15; this.grabTick = 0.05; this.biteAnim = 0.8;
        playSFX('roar'); spawnPopup(opp.head.x, opp.head.y - 26, oppFly ? 'TÓM KẺ BAY!' : 'CẮP LÊN CAO!', this.elem === 'fire' ? '#fb923c' : '#7dd3fc', 15);
      } else if (Math.random() < 0.52) {
        this.atkCd = 2.9; this.breathTimer = 1.45;
        spawnPopup(this.headX, this.headY - 26, this.elem === 'fire' ? 'KHẠC LỬA!' : 'KHẠC BĂNG!', this.elem === 'fire' ? '#fb923c' : '#7dd3fc', 15);
      } else {
        this.atkCd = 2.7; const mp = this.getMouthPos(), a = Math.atan2(opp.chest.y - mp.y, opp.chest.x - mp.x);
        projectiles.push({ kind: 'dragonMeteor', elem: this.elem, x: mp.x, y: mp.y, vx: Math.cos(a) * 13.5, vy: Math.sin(a) * 13.5, owner: this.owner, dragon: this, life: 3.0, color: this.elem === 'fire' ? '#f97316' : '#38bdf8', r: 24, dmg: 44, trail: [] });
        playSFX('roar'); spawnPopup(this.headX, this.headY - 28, 'ĐẠN RỒNG!', this.elem === 'fire' ? '#f97316' : '#7dd3fc', 16);
      }
    }
  } else if (this.phase === 'grounded') {
    this.wingPhase += dt * 3.2;
    const surfY = hasSolidFloorAt(this.x) ? FLOOR - 90 : H + 120;
    if (this.leapTimer > 0) {
      this.vy += grav * 0.9; this.y += this.vy;
      if (this.y >= surfY) { this.y = surfY; this.vy = 0; this.leapTimer = 0; }
    } else {
      this.y += (surfY - this.y) * (surfY > H ? 0.08 : 0.22);
    }
    if (opp) {
      const dx = opp.hip.x - this.x; this.facing = dx >= 0 ? 1 : -1;
      if (Math.abs(dx) > 135 && hasSolidFloorAt(this.x + this.facing * 45)) { this.isWalking = true; this.walkPhase += dt * 8.5; this.x += this.facing * 3.4; }
      if (this.atkCd <= 0 && this.breathTimer <= 0 && this.grabTimer <= 0) {
        const d = dist(this.x, this.y, opp.hip.x, opp.hip.y), oppFly = !opp.isDragonProxy && this.isTargetFlying(opp);
        if (!opp.isDragonProxy && !isGodLike(opp) && oppFly && d < 280) {
          this.atkCd = 2.5; this.vy = -14; this.leapTimer = 0.72; this.x += (opp.hip.x - this.x) * 0.45;
          this.grabbedEnemy = opp; this.grabTimer = 0.85; this.grabTick = 0.05; playSFX('roar');
          spawnPopup(opp.head.x, opp.head.y - 26, 'VỒ KẺ BAY!', '#fde047', 15);
        } else if (d < 195 && Math.random() < 0.4) {
          this.atkCd = 3.1; this.wingGustAnim = 1.0; playSFX('roar'); shake = Math.max(shake, 16);
          spawnRing(this.x, this.y, this.elem === 'fire' ? '#fb923c' : '#bae6fd', 220, 7);
          spawnPopup(this.headX, this.headY - 26, 'PHẨY CÁNH!', '#e2e8f0', 16);
          for (const f of fighters) if (f !== this.owner && !f.dead && !Registry.isFriendly(this.owner, f) && dist(this.x, this.y, f.hip.x, f.hip.y) < 330) dealDamage(this.owner, f, 20, f.chest.x, f.chest.y, (Math.sign(f.hip.x - this.x) || this.facing) * 28, -9, true, 'hit', 'THỔI BAY!', 'torso', true);
        } else if (d < 175 && Math.random() < 0.5) {
          this.atkCd = 2.2; this.biteAnim = 1.0; playSFX('roar');
          dealDamage(this.owner, opp, 32, opp.chest.x, opp.chest.y, this.facing * 15, -6, true, 'explode', 'RỒNG CẮN!', 'torso', true);
        } else {
          this.atkCd = 2.8; this.breathTimer = 1.4;
          spawnPopup(this.headX, this.headY - 26, this.elem === 'fire' ? 'KHẠC LỬA!' : 'KHẠC BĂNG!', this.elem === 'fire' ? '#fb923c' : '#7dd3fc', 15);
        }
      }
    }
  }

  const headBob = this.phase === 'flying' ? Math.sin(this.wingPhase) * 6 : Math.sin(this.walkPhase) * 4;
  this.headX = this.x + this.facing * 130; this.headY = this.y - 44 + headBob;
};

function updateV10Objects(dt, grav) {
  // 1. Hắc Cầu
  for (let i = darkSpheres.length - 1; i >= 0; i--) {
    const ds = darkSpheres[i]; ds.life -= dt; ds.tick -= dt; ds.r += (ds.targetR - ds.r) * 0.18;
    const inDome = (px, py) => { const dx = px - ds.x, dy = py - ds.y; return dy <= 20 && dy >= -ds.r - 14 && Math.hypot(dx, Math.min(0, dy)) <= ds.r + 8; };
    for (const f of fighters) {
      if (f === ds.owner || isGodLike(f) || Registry.isFriendly(ds.owner, f)) continue;
      if (f.nodes.some(n => inDome(n.x, n.y))) {
        const ang = simTime * 16 + f.id * 2.1, gx = ds.x + Math.cos(ang) * (ds.r * 0.65), gy = ds.y - Math.abs(Math.sin(ang * 1.4)) * (ds.r * 0.72) - 10;
        pullW(f.hip, gx, gy, 0.42, 0.16); pullW(f.chest, gx + Math.cos(ang * 2) * 14, gy - 16, 0.34, 0.18);
        if (!f.dead) f.stun = Math.max(f.stun, 0.28);
        if (ds.tick <= 0) {
          if (!f.dead) dealDamage(ds.owner, f, 8, gx, gy, rand(-7, 7), rand(-6, 6), false, 'hit', 'ĐẬP!', 'torso', false);
          spawnSparks(gx, gy, 0, -1, '#c084fc', 5, 7); addDecal(gx, ds.y - 1, 'crack', 14); shake = Math.max(shake, 6);
        }
      }
    }
    for (const m of miniSoldiers) if (m.owner !== ds.owner && !Registry.isFriendly(ds.owner, m.owner) && inDome(m.x, m.y)) { m.x += (ds.x - m.x) * 0.2; if (ds.tick <= 0) m.hp -= 12; }
    if (ds.tick <= 0) ds.tick = 0.22;
    if (ds.life <= 0) {
      playSFX('explode'); flashAlpha = 0.38; shake = Math.max(shake, 24);
      addDecal(ds.x, ds.y - 1, 'scorch', 100); damageTilesAt(ds.x, ds.y, ds.r * 1.15, 1600);
      spawnRing(ds.x, ds.y - 12, '#a855f7', ds.r * 2.2, 12); spawnParts(ds.x, ds.y - 20, '#9333ea', 36, 15, 34, 5.5);
      spawnPopup(ds.x, ds.y - ds.r - 18, 'HẮC CẦU NỔ!', '#e9d5ff', 19);
      for (const f of fighters) if (f !== ds.owner && !f.dead && dist(ds.x, ds.y, f.hip.x, f.hip.y) < ds.r * 1.65) dealDamage(ds.owner, f, ds.owner.stat('damage') * 3.1, f.chest.x, f.chest.y, (Math.sign(f.hip.x - ds.x) || 1) * 24, -14, true, 'hit', 'NỔ HẮC CẦU!', 'torso', false);
      for (const dr of dragons) if (!dr.dead && dr.owner !== ds.owner && dist(ds.x, ds.y, dr.x, dr.y) < ds.r * 1.75) dr.takeDamage(ds.owner.stat('damage') * 3.1, ds.owner, dr.x, dr.y, true);
      darkSpheres.splice(i, 1);
    }
  }

  // 2. Tơ trần
  for (let i = spiderWebs.length - 1; i >= 0; i--) {
    const w = spiderWebs[i]; w.life -= dt; w.sway += dt * 3.2; const wxBot = w.x + Math.sin(w.sway) * 14;
    if (w.burning) {
      w.burnProgress += dt * 2.1;
      if (Math.random() < 0.65) spawnParts(w.x + Math.sin(w.sway) * 8 * w.burnProgress, w.y2 - (w.y2 - w.y1) * w.burnProgress, '#f97316', 2, 3, 14, 3);
      for (const f of fighters) if (!f.dead && f.webSnaredTimer > 0 && Math.abs(f.webSnareX - w.x) < 42 && !isGodLike(f)) { f.webSnaredTimer = 0; f.webSnaredBy = null; f.burnTimer = Math.max(f.burnTimer, 2.0); spawnPopup(f.head.x, f.head.y - 24, 'CHÁY ĐỨT TƠ!', '#fb923c', 14); }
      if (w.burnProgress >= 1) { spiderWebs.splice(i, 1); continue; }
    } else {
      for (const f of fighters) {
        if (f === w.owner || Registry.isFriendly(w.owner, f) || f.dead || isGodLike(f) || f.webSnaredTimer > 0 || f.inCocoon || f.ridingDragon) continue;
        if (distToSeg(f.chest.x, f.chest.y, w.x, w.y1, wxBot, w.y2) < 26 * f.scale) {
          if (f.burnTimer > 0) { w.burning = true; w.burnProgress = 0; playSFX('flame'); spawnPopup(f.head.x, f.head.y - 24, 'ĐỐT TƠ!', '#fb923c', 14); }
          else { f.webSnaredTimer = 6.0; f.webSnaredBy = w.owner; f.webSnareX = w.x; f.webSnareY = CEIL + 58; f.webStruggleTick = 0.55; playSFX('web'); spawnPopup(f.head.x, f.head.y - 24, 'DÍNH TƠ NHỆN!', '#f8fafc', 14); spiderWebs.splice(i, 1); w.removed = true; break; }
        }
      }
    }
    if (!w.removed && w.life <= 0) spiderWebs.splice(i, 1);
  }

  // 3. Tơ bắn
  for (let i = spiderThreads.length - 1; i >= 0; i--) {
    const st = spiderThreads[i]; st.life -= dt;
    if (st.owner.dead || st.life <= 0) { spiderThreads.splice(i, 1); continue; }
    if (st.state === 'fly') {
      st.x += st.vx; st.y += st.vy;
      for (const dw of droppedWeapons) if (dist(st.x, st.y, dw.x, dw.y) < 30) { st.state = 'pullWep'; st.grabbedWeapon = dw; st.life = 0.6; break; }
      if (st.state === 'fly') {
        let blocked = false;
        for (const f of fighters) {
          if (f === st.owner || Registry.isFriendly(st.owner, f) || f.dead) continue;
          if (f.weaponId === 'holySword' && f.canUse('rArm') && f.absoluteStunTimer <= 0 && !f.bloodGodActive && dist(st.x, st.y, f.chest.x, f.chest.y) < 76 * f.scale) {
            spawnSparks(st.x, st.y, f.facing, -1, '#fef08a', 6, 8);
            spawnPopup(f.rHand.x, f.rHand.y - 22, 'THÁNH KIẾM ĐỠ!', '#fef08a', 12);
            playSFX('parry'); spiderThreads.splice(i, 1); blocked = true; break;
          }
          if (dist(st.x, st.y, f.chest.x, f.chest.y) < 28 * f.scale) {
            st.state = 'pullEnemy'; st.grabbedFighter = f; st.life = 0.55;
            spawnPopup(f.head.x, f.head.y - 22, 'TƠ KÉO!', '#f8fafc', 13); break;
          }
        }
        if (blocked) continue;
      }
      if (st.x < WALL_L || st.x > WALL_R || st.y < CEIL || st.y > FLOOR) spiderThreads.splice(i, 1);
    } else if (st.state === 'pullEnemy' && st.grabbedFighter && !st.grabbedFighter.dead) {
      const f = st.grabbedFighter; for (const n of f.nodes) addV(n, (st.owner.chest.x - f.chest.x) * 0.04, (st.owner.chest.y - f.chest.y) * 0.04 - 0.15);
    } else if (st.state === 'pullWep') {
      if (!st.grabbedWeapon || !droppedWeapons.includes(st.grabbedWeapon)) { spiderThreads.splice(i, 1); continue; }
      const dw = st.grabbedWeapon; dw.x += (st.owner.rHand.x - dw.x) * 0.25; dw.y += (st.owner.rHand.y - dw.y) * 0.25;
      if (dist(dw.x, dw.y, st.owner.rHand.x, st.owner.rHand.y) < 28 && st.owner.weaponId === 'none') { st.owner.weaponId = dw.id; const idx = droppedWeapons.indexOf(dw); if (idx >= 0) droppedWeapons.splice(idx, 1); spiderThreads.splice(i, 1); }
    }
  }

  // 4. Kén Nhện
  for (let i = cocoons.length - 1; i >= 0; i--) {
    const coc = cocoons[i]; coc.life -= dt; coc.tick -= dt;
    if (coc.burning) {
      coc.burnTimer -= dt; if (Math.random() < 0.7) spawnParts(coc.x + rand(-18, 18), coc.y + rand(-26, 26), '#f97316', 2, 4, 14, 3.8);
      if (coc.burnTimer <= 0) {
        if (coc.target.inCocoon === coc) coc.target.inCocoon = null;
        if (!coc.target.dead && !isGodLike(coc.target)) { coc.target.burnTimer = Math.max(coc.target.burnTimer, 2.5); coc.target.burnOwner = coc.burnOwner; }
        explodeAt(coc.x, coc.y, coc.burnOwner, 90, 26, 12, '#f97316', true); spawnPopup(coc.x, coc.y - 26, 'NỔ KÉN!', '#fb923c', 16);
        cocoons.splice(i, 1); continue;
      }
    }
    if (coc.hitCount >= 20 || coc.life <= 0 || coc.target.dead || coc.owner.dead) {
      if (coc.target.inCocoon === coc) coc.target.inCocoon = null;
      if (coc.hitCount >= 20) { spawnRing(coc.x, coc.y, '#f8fafc', 65, 5); spawnPopup(coc.x, coc.y - 24, 'PHÁ KÉN!', '#4ade80', 14); }
      cocoons.splice(i, 1); continue;
    }
    if (coc.tick <= 0) {
      coc.tick = 0.35; const t = coc.target;
      if (t.invulnTimer <= 0 && t.shieldTimer <= 0 && !isGodLike(t)) {
        const drain = Math.max(3, t.totalMaxHp() * 0.022);
        if (t.pixelTimer > 0) { t.pixelHp = Math.max(0, t.pixelHp - drain); t.hp = Math.max(0, Math.round(t.pixelHp)); }
        else { t.parts.torso.hp = Math.max(0, t.parts.torso.hp - drain); t.hp = Math.max(0, Math.round(t.totalHp())); }
        t.lastAttackerId = coc.owner ? coc.owner.id : t.lastAttackerId;
        if (coc.owner && coc.owner.matchStats) coc.owner.matchStats.dmgDealt += drain;
        if (t.matchStats) t.matchStats.dmgTaken += drain;
        t.hurtFlash = 0.6; spawnDmg(coc.x, coc.y - 12, drain, '#86efac', false); coc.owner.healHp(drain, false);
        spawnParts(coc.x, coc.y, '#4ade80', 3, 3, 18, 2.5); checkDeathOrAnime(t);
      }
    }
  }

  // 5. Đấm Máu & Chân Máu
  for (let i = bloodFists.length - 1; i >= 0; i--) {
    const bf = bloodFists[i]; 
    bf.life -= dt; 
    bf.x += bf.vx;
    bf.y += (bf.vy || 0);
    if (Math.random() < 0.75) spawnParts(bf.x, bf.y + rand(-36, 36), '#dc2626', 2, 5, 16, 4.5);
    for (const f of fighters) {
      if (f === bf.owner || Registry.isFriendly(bf.owner, f) || f.dead || bf.hitSet.has(f.id)) continue;
      if (f.weaponId === 'holySword' && f.canUse('rArm') && f.absoluteStunTimer <= 0 && !f.bloodGodActive && dist(bf.x, bf.y, f.chest.x, f.chest.y) < 76 * f.scale + bf.r * 0.4) {
        bf.vx = -bf.vx; bf.owner = f; bf.hitSet.clear();
        spawnPopup(f.rHand.x, f.rHand.y - 24, 'THÁNH KIẾM ĐỠ!', '#fef08a', 13); playSFX('parry'); continue;
      }
      if (dist(bf.x, bf.y, f.chest.x, f.chest.y) < bf.r + 24 * f.scale) {
        bf.hitSet.add(f.id);
        dealDamage(bf.owner, f, bf.owner.stat('damage') * 2.5, bf.x, bf.y, Math.sign(bf.vx) * 24, -14, true, 'explode', 'ĐẠI QUYỀN MÁU!', 'torso', true, false, true, false, false, false, true);
        shake = Math.max(shake, 14);
      }
    }
    for (const dr of dragons) if (!dr.dead && dr.owner !== bf.owner && !Registry.isFriendly(bf.owner, dr.owner) && !bf.hitSet.has('dr' + dr.id) && dist(bf.x, bf.y, dr.x, dr.y) < bf.r + 56) { bf.hitSet.add('dr' + dr.id); dr.takeDamage(bf.owner.stat('damage') * 2.5, bf.owner, bf.x, bf.y, true); }
    for (const pt of Registry.getActivePets()) {
      if (!pt.dead && pt.owner !== bf.owner && !Registry.isFriendly(bf.owner, pt.owner) && !bf.hitSet.has('pt' + pt.id) && dist(bf.x, bf.y, pt.x, pt.y) < bf.r + (pt.hitR || 56) && typeof pt.takeDamage === 'function') {
        bf.hitSet.add('pt' + pt.id);
        pt.takeDamage(bf.owner.stat('damage') * 2.5, bf.owner, bf.x, bf.y, true);
      }
    }
    if (bf.life <= 0 || bf.x < WALL_L - 80 || bf.x > WALL_R + 80) bloodFists.splice(i, 1);
  }
  for (let i = bloodFeet.length - 1; i >= 0; i--) {
    const bft = bloodFeet[i]; bft.life -= dt;
    if (!bft.stomped) {
      bft.y += bft.vy;
      const holyDef = fighters.find(f => f !== bft.owner && !Registry.isFriendly(bft.owner, f) && !f.dead && f.weaponId === 'holySword' && f.canUse('rArm') && f.absoluteStunTimer <= 0 && !f.bloodGodActive && dist(bft.x, bft.y, f.chest.x, f.chest.y) < 82 * f.scale);
      if (holyDef) {
        spawnRing(holyDef.chest.x, holyDef.chest.y, '#fef08a', 110, 8);
        spawnPopup(holyDef.head.x, holyDef.head.y - 30, 'THÁNH KIẾM CHẶN!', '#fef08a', 15);
        playSFX('parry'); bloodFeet.splice(i, 1); continue;
      }
      const sy = getSurf(bft.x, bft.y);
      if (bft.y >= sy - 32 && sy <= H) {
        bft.y = sy - 32; bft.stomped = true; bft.life = Math.min(bft.life, 0.4);
        playSFX('explode'); shake = Math.max(shake, 18); addDecal(bft.x, sy - 1, 'crack', 68);
        damageTilesAt(bft.x, sy, 130, 1800);
        spawnRing(bft.x, sy - 4, '#dc2626', 180, 10); spawnParts(bft.x, sy - 10, '#991b1b', 28, 13, 28, 6);
        for (const f of fighters) if (f !== bft.owner && !Registry.isFriendly(bft.owner, f) && !f.dead && Math.abs(f.hip.x - bft.x) < 128 && f.hip.y > sy - 200) dealDamage(bft.owner, f, bft.owner.stat('damage') * 2.6, f.chest.x, f.chest.y, (f.hip.x >= bft.x ? 1 : -1) * 18, -16, true, 'hit', 'CỰ CƯỚC MÁU!', 'torso', true, false, true, false, false, false, true);
        for (const dr of dragons) if (!dr.dead && dr.owner !== bft.owner && !Registry.isFriendly(bft.owner, dr.owner) && Math.abs(dr.x - bft.x) < 145 && dr.y > sy - 220) dr.takeDamage(bft.owner.stat('damage') * 2.6, bft.owner, dr.x, dr.y, true);
        for (const pt of Registry.getActivePets()) {
          if (!pt.dead && pt.owner !== bft.owner && !Registry.isFriendly(bft.owner, pt.owner) && Math.abs(pt.x - bft.x) < 145 + (pt.hitR || 0) && pt.y > sy - 220 && typeof pt.takeDamage === 'function') {
            pt.takeDamage(bft.owner.stat('damage') * 2.6, bft.owner, pt.x, pt.y, true);
          }
        }
      }
    }
    if (bft.life <= 0 || bft.y > H + 120) bloodFeet.splice(i, 1);
  }

  // 6. v13: Đại Huyết Châm (xuyên mọi thứ, kể cả bất tử / Thánh Kiếm / Cổng)
  for (let i = bloodNeedles.length - 1; i >= 0; i--) {
    const bn = bloodNeedles[i]; bn.life -= dt; bn.x += bn.vx; bn.y += bn.vy;
    let rm = bn.life <= 0 || bn.x < WALL_L - 40 || bn.x > WALL_R + 40 || bn.y < CEIL - 40 || bn.y > H + 40;
    for (const f of fighters) {
      if (f === bn.owner || Registry.isFriendly(bn.owner, f) || f.dead) continue;
      if (dist(bn.x, bn.y, f.chest.x, f.chest.y) < (bn.pierceAll ? 42 : 28) * f.scale || dist(bn.x, bn.y, f.head.x, f.head.y) < f.head.r + (bn.pierceAll ? 22 : 12)) {
        dealDamage(bn.owner, f, bn.dmg || (bn.owner.stat('damage') * 2.5), bn.x, bn.y, Math.sign(bn.vx) * 20, -6, true, 'blood', `ĐẠI HUYẾT CHÂM ×${bn.multLabel || '1.0'}!`, null, true, false, true, false, false, false, true, 0, !!bn.pierceAll);
        rm = true; break;
      }
    }
    if (!rm) for (const dr of dragons) if (!dr.dead && dr.owner !== bn.owner && !Registry.isFriendly(bn.owner, dr.owner) && dist(bn.x, bn.y, dr.x, dr.y) < 58) { dr.takeDamage(bn.dmg || Math.max(85, dr.maxHp * 0.14), bn.owner, bn.x, bn.y, true); rm = true; break; }
    if (!rm) for (const pt of Registry.getActivePets()) {
      if (!pt.dead && pt.owner !== bn.owner && !Registry.isFriendly(bn.owner, pt.owner) && dist(bn.x, bn.y, pt.x, pt.y) < (pt.hitR || 58) && typeof pt.takeDamage === 'function') {
        pt.takeDamage(bn.dmg || Math.max(85, pt.maxHp * 0.14), bn.owner, bn.x, bn.y, true);
        rm = true;
        break;
      }
    }
    if (rm) bloodNeedles.splice(i, 1);
  }

  // 6b. v13: Huyết Vũ Châm (25 châm nhỏ — Thánh Kiếm đỡ được, Hư Không Thần hút được, cắm cả xác chết & bất tử)
  for (let i = bloodRainNeedles.length - 1; i >= 0; i--) {
    const brn = bloodRainNeedles[i]; brn.life -= dt; brn.x += brn.vx; brn.y += brn.vy;
    let rm = brn.life <= 0 || brn.x < WALL_L - 30 || brn.x > WALL_R + 30 || brn.y < CEIL - 30 || brn.y > H + 30;
    for (const f of fighters) {
      if (f === brn.owner || Registry.isFriendly(brn.owner, f) || f.corpseEaten || f.voidDead) continue;
      if (!f.dead && f.weaponId === 'holySword' && f.canUse('rArm') && !f.bloodGodActive && dist(brn.x, brn.y, f.chest.x, f.chest.y) < 76 * f.scale) {
        spawnSparks(brn.x, brn.y, f.facing, -1, '#fef08a', 6, 8);
        rm = true; break;
      }
      if (dist(brn.x, brn.y, f.chest.x, f.chest.y) < 30 * f.scale || dist(brn.x, brn.y, f.head.x, f.head.y) < f.head.r + 12) {
        const pk = guessHitPart(f, brn.x, brn.y);
        f.bloodPins[pk] = (f.bloodPins[pk] || 0) + 1;
        const drainAmt = f.dead ? (f.totalMaxHp() * 0.15) : (f.parts[pk].max * 0.15);
        if (!f.dead) {
          f.lastAttackerId = brn.owner ? brn.owner.id : f.lastAttackerId;
          if (f.pixelTimer > 0) { f.pixelHp = Math.max(0, f.pixelHp - drainAmt); f.hp = Math.max(0, Math.round(f.pixelHp)); }
          else { f.parts[pk].hp = Math.max(0, f.parts[pk].hp - drainAmt); f.hp = Math.max(0, Math.round(f.totalHp())); }
          f.hurtFlash = 1;
          if (brn.owner && brn.owner.matchStats) brn.owner.matchStats.dmgDealt += drainAmt;
          if (f.matchStats) f.matchStats.dmgTaken += drainAmt;
          checkDeathOrAnime(f);
          if (brn.owner && !brn.owner.dead) brn.owner.blackBlood += drainAmt;
        } else if (!f.corpseDrained) {
          f.corpseDrained = true;
          if (brn.owner && !brn.owner.dead) brn.owner.blackBlood += drainAmt;
        }
        spawnParts(brn.x, brn.y, '#dc2626', 6, 5, 16, 3);
        spawnPopup(brn.x, brn.y - 16, `-15% ${PART_LABELS[pk].toUpperCase()}`, '#fca5a5', 11);
        rm = true; break;
      }
    }
    if (rm) bloodRainNeedles.splice(i, 1);
  }

  // 7. Cổng Hư Không
  for (let i = portals.length - 1; i >= 0; i--) {
    const pt = portals[i]; pt.life -= dt;
    if (pt.kind === 'out' && pt.payload && !pt.fired) {
      pt.delay -= dt;
      if (pt.delay <= 0) {
        pt.fired = true;
        const tgt = (pt.target && !pt.target.dead && !Registry.isFriendly(pt.owner, pt.target)) ? pt.target : fighters.find(f => f !== pt.owner && !f.dead && !Registry.isFriendly(pt.owner, f));
        const a = tgt ? Math.atan2(tgt.chest.y - pt.y, tgt.chest.x - pt.x) : 0;
        const p = pt.payload;
        if (p.type === 'proj') {
          const sp = Math.max(14, Math.hypot(p.data.vx, p.data.vy));
          p.data.x = pt.x; p.data.y = pt.y; p.data.vx = Math.cos(a) * sp; p.data.vy = Math.sin(a) * sp;
        if (p.data.homing) p.data.target = tgt;
          projectiles.push(p.data);  
        } else if (p.type === 'breath') {
          const sp = Math.hypot(p.data.vx, p.data.vy) || 14;
          p.data.x = pt.x; p.data.y = pt.y; p.data.vx = Math.cos(a) * sp; p.data.vy = Math.sin(a) * sp;
          dragonBreaths.push(p.data);
        } else if (p.type === 'weapon') {
          p.data.x = pt.x; p.data.y = pt.y; p.data.vx = Math.cos(a) * 20; p.data.vy = Math.sin(a) * 20;
          droppedWeapons.push(p.data);
        } else if (p.type === 'net') {
          p.data.x = pt.x; p.data.y = pt.y; p.data.vx = Math.cos(a) * 16; p.data.vy = Math.sin(a) * 16;
          nets.push(p.data);
        } else if (p.type === 'bloodFist') {
          p.data.x = pt.x; 
          p.data.y = pt.y; 
          const spd = 24;
          p.data.vx = Math.cos(a) * spd;
          p.data.vy = Math.sin(a) * spd;
          bloodFists.push(p.data);
        } else if (p.type === 'bloodFoot') {
          p.data.x = tgt ? tgt.hip.x : pt.x; p.data.y = CEIL - 90;
          bloodFeet.push(p.data);
        } else if (p.type === 'bloodRain') {
          p.data.x = pt.x; p.data.y = pt.y; p.data.vx = Math.cos(a) * 20; p.data.vy = Math.sin(a) * 20;
          bloodRainNeedles.push(p.data);
        }
        spawnRing(pt.x, pt.y, '#38bdf8', 58, 4);
      }
    }
    if (pt.life <= 0) portals.splice(i, 1);
  }

  // 7b. v13: Timers cho Đoạt Giới Môn / Phán Quyết / Quái Vật Vực Thẳm
  for (let i = portalSevers.length - 1; i >= 0; i--) { portalSevers[i].life -= dt; if (portalSevers[i].life <= 0) portalSevers.splice(i, 1); }
  for (let i = guillotines.length - 1; i >= 0; i--) { guillotines[i].life -= dt; if (guillotines[i].life <= 0) guillotines.splice(i, 1); }
  for (let i = abyssMaws.length - 1; i >= 0; i--) { abyssMaws[i].life -= dt; if (abyssMaws[i].life <= 0) abyssMaws.splice(i, 1); }

  // 8. Trinh Nữ Sắt
  for (let i = ironMaidens.length - 1; i >= 0; i--) {
    const im = ironMaidens[i]; im.life -= dt; im.tick -= dt;
    const t = im.target;
    if (!t || t.dead || im.life <= 0) {
      if (t && t.inIronMaiden === im) t.inIronMaiden = null;
      ironMaidens.splice(i, 1); continue;
    }
    if (im.tick <= 0 && im.totalDealt < im.maxTotal) {
      im.tick = 0.38;
      const chunk = Math.min(im.maxTotal - im.totalDealt, im.maxTotal / 6);
      im.totalDealt += chunk;
      const maxTot = Math.max(1, t.totalMaxHp());
      t.lastAttackerId = im.owner ? im.owner.id : t.lastAttackerId;
      if (t.pixelTimer > 0) { t.pixelHp = Math.max(0, t.pixelHp - chunk); t.hp = Math.max(0, Math.round(t.pixelHp)); }
      else {
        for (const p of Object.values(t.parts)) p.hp = Math.max(0, p.hp - chunk * (p.max / maxTot));
        t.hp = Math.max(0, Math.round(t.totalHp()));
      }
      t.hurtFlash = 1; playSFX('ironMaiden');
      if (im.owner && im.owner.matchStats) im.owner.matchStats.dmgDealt += chunk;
      if (t.matchStats) t.matchStats.dmgTaken += chunk;
      spawnDmg(im.x, im.y - 24, chunk, '#ef4444', true);
      spawnParts(im.x, im.y, '#dc2626', 8, 6, 18, 3);
      checkDeathOrAnime(t);
    }
  }

  // 9. Excalibur
  for (let i = excaliburs.length - 1; i >= 0; i--) {
    const ex = excaliburs[i]; ex.life -= dt;
    const p = 1 - ex.life / ex.maxLife;
    if (p >= 0.42 && !ex.hitDone) {
      ex.hitDone = true; shake = Math.max(shake, 26); flashAlpha = 0.65;
      damageTilesAt(W / 2, FLOOR, W, 2400);
      spawnRing(W / 2, FLOOR - 18, '#fef08a', 480, 14);
      for (const f of fighters) {
        if (f === ex.owner || Registry.isFriendly(ex.owner, f) || f.dead) continue;
        const dmg = f.totalMaxHp() * 0.15;
        if (f.invulnTimer <= 0 && f.shieldTimer <= 0) {
          const maxTot = Math.max(1, f.totalMaxHp());
          if (f.pixelTimer > 0) { f.pixelHp = Math.max(0, f.pixelHp - dmg); f.hp = Math.max(0, Math.round(f.pixelHp)); }
          else { for (const pt of Object.values(f.parts)) pt.hp = Math.max(0, pt.hp - dmg * (pt.max / maxTot)); f.hp = Math.max(0, Math.round(f.totalHp())); }
          f.hurtFlash = 1;
          f.lastAttackerId = ex.owner ? ex.owner.id : f.lastAttackerId;
          if (ex.owner && ex.owner.matchStats) ex.owner.matchStats.dmgDealt += dmg;
          if (f.matchStats) f.matchStats.dmgTaken += dmg;
          spawnDmg(f.chest.x, f.chest.y - 16, dmg, '#fef08a', true);
          for (const n of f.nodes) addV(n, ex.facing * 18, -9);
          checkDeathOrAnime(f);
        }
      }
      for (const dr of dragons) if (!dr.dead && dr.owner !== ex.owner && !Registry.isFriendly(ex.owner, dr.owner)) dr.takeDamage(dr.maxHp * 0.15, ex.owner, dr.x, dr.y, true);
    }
    if (ex.life <= 0) excaliburs.splice(i, 1);
  }

  // 10. Hơi thở Rồng
  for (let i = dragonBreaths.length - 1; i >= 0; i--) {
    const br = dragonBreaths[i]; br.life -= dt; br.x += br.vx; br.y += br.vy; br.r += dt * 16;
    if (br.elem === 'fire') { if (Math.random() < 0.25) igniteWebsAndCocoonsAt(br.x, br.y, br.r + 14, br.owner); }
    else for (const h of hazards) if (h.kind === 'firePuddle' && dist(br.x, br.y, h.x, h.y) < br.r + 44) { h.kind = 'glue'; h.life = Math.min(h.life, 4); spawnParts(h.x, h.y - 6, '#e0f2fe', 6, 4, 16, 3); }
    for (const f of fighters) {
      if (f === br.owner || Registry.isFriendly(br.owner, f) || f.dead || br.hitSet.has(f.id)) continue;
      if (f.weaponId === 'holySword' && f.canUse('rArm') && f.absoluteStunTimer <= 0 && !f.bloodGodActive && dist(br.x, br.y, f.chest.x, f.chest.y) < 76 * f.scale) {
        br.hitSet.add(f.id); br.vx = -br.vx; br.vy = -br.vy; br.owner = f;
        spawnSparks(br.x, br.y, f.facing, -1, '#fef08a', 5, 7); playSFX('parry'); continue;
      }
      if (dist(br.x, br.y, f.chest.x, f.chest.y) < br.r + 22 * f.scale) {
        br.hitSet.add(f.id);
        if (br.elem === 'fire') {
          if (dealDamage(br.owner, f, 9.5, br.x, br.y, Math.sign(br.vx) * 4, -1.5, false, 'flame', null, 'torso', false, false, false, false, false, false) && !isGodLike(f) && !f.dead) { f.burnTimer = Math.max(f.burnTimer, 3.0); f.burnOwner = br.owner; }
        } else if (dealDamage(br.owner, f, 6.5, br.x, br.y, Math.sign(br.vx) * 3.5, -1, false, 'block', 'ĐÓNG BĂNG!', 'torso', false, false, false, false, true) && !isGodLike(f) && !f.dead) f.freezeTimer = Math.max(f.freezeTimer, 1.35);
      }
    }
    for (const dr of dragons) if (dr !== br.dragon && !dr.dead && dr.owner !== br.owner && !Registry.isFriendly(br.owner, dr.owner) && !br.hitSet.has('dr' + dr.id) && dist(br.x, br.y, dr.x, dr.y) < br.r + 48) { br.hitSet.add('dr' + dr.id); dr.takeDamage(7.5, br.owner, br.x, br.y, true); }
    if (br.y >= FLOOR - 4 && !isVoidMap && !isGravityRoom) { if (Math.random() < 0.16) addDecal(br.x, FLOOR - 1, br.elem === 'fire' ? 'scorch' : 'crack', 14); br.life = 0; }
    if (br.life <= 0 || br.x < WALL_L - 80 || br.x > WALL_R + 80) dragonBreaths.splice(i, 1);
  }

  for (const dr of dragons) dr.update(dt, grav);
}

function updateWorld(dt, grav) {
  matchElapsed += dt;

  if (windmill) {
    windmill.angle += windmill.speed * dt;
    for (let b = 0; b < windmill.count; b++) {
      const a = windmill.angle + (b * Math.PI * 2) / windmill.count;
      const ex = windmill.cx + Math.cos(a) * windmill.bladeLen;
      const ey = windmill.cy + Math.sin(a) * windmill.bladeLen;
      const tx = -Math.sin(a), ty = Math.cos(a);
      for (const f of fighters) {
        if (f.dead || f.ridingDragon) continue;
        if (distToSeg(f.chest.x, f.chest.y, windmill.cx, windmill.cy, ex, ey) < windmill.bladeW * 0.72 + 16 * f.scale) {
          for (const n of f.nodes) addV(n, tx * 2.2, ty * 2.2 - 0.35);
          if (!isGodLike(f) && Math.random() < 0.12) f.stun = Math.max(f.stun, 0.2);
        }
      }
      for (const dr of dragons) {
        if (dr.dead) continue;
        if (distToSeg(dr.x, dr.y, windmill.cx, windmill.cy, ex, ey) < windmill.bladeW * 0.8 + 38) {
          dr.vx += tx * 1.8; dr.vy += ty * 1.8;
        }
      }
    }
  }

  if (truck) {
    truck.x += truck.vx;
    for (const f of fighters) {
      if (f.dead || truck.hitSet.has(f.id)) continue;
      if (Math.abs(f.hip.x - truck.x) < 105 && f.hip.y > truck.y - 50) {
        truck.hitSet.add(f.id); for (const n of f.nodes) addV(n, truck.dir * 32, -16);
        shake = 24; playSFX('explode'); spawnSparks(f.chest.x, f.chest.y, truck.dir, -0.5, '#fef08a', 18, 13);
        if (f === truck.target) {
          f.isekaiPending = false; f.isekaiUsed = true; f.isekaiActive = true; f.unyieldingActive = false; f.stun = 0; f.freezeTimer = 0;
          f.weaponId = 'holySword'; f.healAllPartsFull();
          queueCam({ type: 'isekai', fighter: f, timer: 4.0, maxTimer: 4.0 }); playSFX('isekaiChime');
        } else dealDamage(null, f, 36, f.chest.x, f.chest.y, truck.dir * 24, -12, true, 'explode', 'TÔNG BAY!', 'torso', true);
      }
    }
    if (truck.x < WALL_L - 280 || truck.x > WALL_R + 280) truck = null;
  }

  for (let i = snakes.length - 1; i >= 0; i--) {
    const sn = snakes[i]; sn.life -= dt; sn.biteCd -= dt; sn.phase += dt * 18;
    sn.vy += (isGravityRoom ? 0.45 : grav * 0.7); sn.x += sn.vx; sn.y += sn.vy; sn.vx *= 0.94;
    if (isGravityRoom && sn.y > H + 20) { snakes.splice(i, 1); continue; }
    const sy = getSurf(sn.x, sn.y); if (sn.y > sy - 5) { sn.y = sy - 5; sn.vy = 0; }
    if (!isWindmillMap) sn.x = clamp(sn.x, WALL_L + 10, WALL_R - 10);
    let nearest = null, nd = 9999; for (const f of fighters) if (!f.dead && !Registry.isFriendly(sn.owner, f)) { const d = dist(sn.x, sn.y, f.hip.x, f.hip.y); if (d < nd) { nd = d; nearest = f; } }
    if (nearest) { const dir = Math.sign(nearest.hip.x - sn.x) || 1; sn.x += dir * 3.1; sn.vx = dir * 0.6; if (nd < 34 && sn.biteCd <= 0) { sn.biteCd = 0.75; dealDamage(sn.owner || null, nearest, sn.dmg, sn.x, sn.y, dir * 3, -2, false, 'hit', 'CẮN!', 'lLeg', true); } }
    if (sn.life <= 0 || sn.y > H + 40) snakes.splice(i, 1);
  }

  for (let i = drawnWalls.length - 1; i >= 0; i--) { drawnWalls[i].life -= dt; if (drawnWalls[i].life <= 0) drawnWalls.splice(i, 1); }

  if (musicBoxTimer > 0) {
    musicBoxTimer -= dt;
    if (musicBoxOwner && Math.random() < 0.28) {
      const bx = musicBoxOwner.hip.x + 26, by = Math.min(FLOOR - 24, getSurf(bx, musicBoxOwner.hip.y) - 24);
      musicNotes.push({ x: bx + rand(-14, 14), y: by, vx: rand(-1.8, 1.8), vy: rand(-3.2, -1.6), ch: Math.random() < 0.5 ? '♪' : '♫', col: ['#fde047', '#38bdf8', '#fb7185', '#4ade80', '#c084fc'][Math.floor(Math.random() * 5)], life: 1.3, sz: rand(16, 24) });
    }
  }
  for (let i = musicNotes.length - 1; i >= 0; i--) { const m = musicNotes[i]; m.life -= dt; m.x += m.vx + Math.sin(simTime * 9 + i) * 0.6; m.y += m.vy; if (m.life <= 0) musicNotes.splice(i, 1); }
  for (let i = domains.length - 1; i >= 0; i--) { domains[i].life -= dt; if (domains[i].life <= 0 || domains[i].owner.dead) domains.splice(i, 1); }

  for (let i = stonePillars.length - 1; i >= 0; i--) {
    const sp = stonePillars[i]; sp.life -= dt; sp.h += (sp.targetH - sp.h) * 0.24;
    if (isGravityRoom) { sp.y += 6; if (sp.y > H + 100) { stonePillars.splice(i, 1); continue; } }
    if (sp.owner && !sp.owner.dead) {
      sp.healTimer -= dt;
      if (sp.healTimer <= 0) {
        sp.healTimer += 1.0;
        const amt = sp.owner.totalMaxHp() * 0.05;
        sp.owner.healHp(amt, false);
        healBeams.push({ x1: sp.x, y1: sp.y - sp.h * 0.72, x2: sp.owner.chest.x, y2: sp.owner.chest.y, life: 0.34, maxLife: 0.34 });
        spawnPopup(sp.owner.head.x, sp.owner.head.y - 24, `+5% HP`, '#4ade80', 11);
      }
    }
    if (sp.life <= 0) stonePillars.splice(i, 1);
  }
  for (let i = healBeams.length - 1; i >= 0; i--) {
    healBeams[i].life -= dt;
    if (healBeams[i].life <= 0) healBeams.splice(i, 1);
  }

  for (let i = vines.length - 1; i >= 0; i--) {
    const v = vines[i]; v.life -= dt;
    if (v.burning) {
      v.burnTimer -= dt;
      if (Math.random() < 0.7) spawnParts(v.target.hip.x + rand(-18, 18), v.target.hip.y + rand(-22, 10), '#f97316', 2, 3, 14, 3);
      if (v.burnTimer <= 0) { v.target.vineTimer = 0; if (!isGodLike(v.target)) { v.target.burnTimer = Math.max(v.target.burnTimer, 2.0); v.target.burnOwner = v.burnOwner; } vines.splice(i, 1); continue; }
    }
    if (v.life <= 0 || v.target.dead || isGravityRoom) vines.splice(i, 1);
  }
  for (let i = flytraps.length - 1; i >= 0; i--) {
    const ft = flytraps[i]; ft.life -= dt; ft.tick -= dt;
    if (isGravityRoom || ft.target.dead || ft.life <= 0 || isGodLike(ft.target)) { if (ft.target.trappedBy === ft) ft.target.trappedBy = null; flytraps.splice(i, 1); continue; }
    pullW(ft.target.hip, ft.x, FLOOR - 54, 0.35, 0.22); ft.target.stun = Math.max(ft.target.stun, 0.2);
    if (ft.tick <= 0) { ft.tick = 0.32; dealDamage(ft.owner, ft.target, Math.max(2, ft.owner.stat('damage') * 0.35), ft.x, FLOOR - 54, 0, 0, false, 'hit', 'CẮN!', 'torso', true); }
  }
  for (let i = kingCannons.length - 1; i >= 0; i--) {
    const kc = kingCannons[i]; kc.life -= dt; kc.recoil *= 0.82;
    if (kc.delay > 0) { kc.delay -= dt; continue; }
    if (!kc.fired) {
      kc.fired = true; kc.recoil = 12; const a = Math.atan2(kc.ty - kc.y, kc.tx - kc.x);
      projectiles.push({ kind: 'bullet', x: kc.x + Math.cos(a) * 26, y: kc.y + Math.sin(a) * 26, vx: Math.cos(a) * 23, vy: Math.sin(a) * 23, owner: kc.owner, life: 1.6, color: '#fbbf24', r: 6.5, dmg: kc.owner.stat('damage') * 0.9 });
      playSFX('gun'); shake = Math.max(shake, 6);
    }
    if (kc.life <= 0) kingCannons.splice(i, 1);
  }
  for (let i = miniSoldiers.length - 1; i >= 0; i--) {
    const m = miniSoldiers[i]; m.life -= dt; m.atkCd -= dt; m.swing = Math.max(0, m.swing - dt * 4); m.phase += dt * 14;
    if (!isGravityRoom && !isVoidMap) m.y = FLOOR - 14;
    if (isGravityRoom) { m.y += 7; if (m.y > H + 30) { miniSoldiers.splice(i, 1); continue; } }
    if (m.life <= 0 || m.hp <= 0 || m.owner.dead) { spawnParts(m.x, m.y - 10, '#fbbf24', 6, 5, 16, 3); miniSoldiers.splice(i, 1); continue; }
    const opp = fighters.find(f => f !== m.owner && !f.dead && !Registry.isFriendly(m.owner, f)); if (!opp) continue;
    const dx = opp.hip.x - m.x; m.facing = dx >= 0 ? 1 : -1;
    if (Math.abs(dx) > 30) m.x += m.facing * 3.4;
    else if (m.atkCd <= 0) { m.atkCd = 0.6; m.swing = 1; dealDamage(m.owner, opp, m.dmg, opp.hip.x, opp.hip.y, m.facing * 3.5, -1, false, 'hit', null, 'lLeg', true); }
  }

  // Lưới
  for (let i = nets.length - 1; i >= 0; i--) {
    const nt = nets[i]; nt.life -= dt; nt.vy += grav * 0.35; nt.x += nt.vx; nt.y += nt.vy; nt.rot = (nt.rot || 0) + 0.06; nt.squash = Math.sin(simTime * 14) * 0.14;
    if (nt.burning) { nt.burnTimer -= dt; if (Math.random() < 0.7) spawnParts(nt.x + rand(-28, 28), nt.y + rand(-20, 20), '#f97316', 2, 3, 14, 3); if (nt.burnTimer <= 0) { nets.splice(i, 1); continue; } }
    let hit = false, blocked = false;
    for (const f of fighters) {
      if (f === nt.owner || Registry.isFriendly(nt.owner, f) || f.dead) continue;
      if (f.weaponId === 'holySword' && f.canUse('rArm') && f.absoluteStunTimer <= 0 && !f.bloodGodActive && dist(nt.x, nt.y, f.chest.x, f.chest.y) < 76 * f.scale + nt.r * 0.4) {
        nt.vx = -nt.vx * 1.2; nt.vy = -6; nt.owner = f;
        spawnSparks(nt.x, nt.y, f.facing, -1, '#fef08a', 8, 8);
        spawnPopup(f.rHand.x, f.rHand.y - 24, 'THÁNH KIẾM ĐỠ!', '#fef08a', 13);
        playSFX('parry'); blocked = true; break;
      }
      if (!isGodLike(f) && dist(nt.x, nt.y, f.hip.x, f.hip.y) < nt.r * 0.85 + 26) {
        f.netTimer = 3.5; hit = true;
        spawnPopup(f.head.x, f.head.y - 24, 'BỊ TRÓI LƯỚI!', '#fde047', 14);
        spawnRing(f.hip.x, f.hip.y, '#eab308', 95, 5); break;
      }
    }
    if (blocked) continue;
    if (hit || nt.life <= 0 || nt.y > H + 30) nets.splice(i, 1);
  }
  for (let i = hooks.length - 1; i >= 0; i--) {
    const hk = hooks[i]; hk.life -= dt; if (hk.owner.dead || hk.life <= 0) { hooks.splice(i, 1); continue; }
    if (hk.state === 'fly') {
      hk.x += hk.vx; hk.y += hk.vy;
      let blocked = false;
      for (const f of fighters) {
        if (f === hk.owner || Registry.isFriendly(hk.owner, f) || f.dead) continue;
        if (f.weaponId === 'holySword' && f.canUse('rArm') && f.absoluteStunTimer <= 0 && !f.bloodGodActive && dist(hk.x, hk.y, f.chest.x, f.chest.y) < 76 * f.scale) {
          spawnSparks(hk.x, hk.y, f.facing, -1, '#fef08a', 8, 8);
          spawnPopup(f.rHand.x, f.rHand.y - 24, 'THÁNH KIẾM ĐỠ!', '#fef08a', 13);
          playSFX('parry'); hooks.splice(i, 1); blocked = true; break;
        }
        if (dist(hk.x, hk.y, f.chest.x, f.chest.y) < 28 * f.scale) {
          hk.state = 'pullEnemy'; hk.target = f; hk.life = 0.55;
          spawnPopup(f.head.x, f.head.y - 20, 'KÉO LẠI!', '#bae6fd', 12); break;
        }
      }
      if (blocked) continue;
      if (hk.state === 'fly' && (hk.x <= WALL_L + 6 || hk.x >= WALL_R - 6 || hk.y <= CEIL + 6 || hk.y >= FLOOR - 6)) { hk.state = 'pullSelf'; hk.px = clamp(hk.x, WALL_L + 8, WALL_R - 8); hk.py = clamp(hk.y, CEIL + 8, FLOOR - 8); hk.life = 0.55; }
    } else if (hk.state === 'pullEnemy' && hk.target) for (const n of hk.target.nodes) addV(n, (hk.owner.chest.x - hk.target.chest.x) * 0.036, (hk.owner.chest.y - hk.target.chest.y) * 0.036 - 0.2);
    else if (hk.state === 'pullSelf') for (const n of hk.owner.nodes) addV(n, (hk.px - hk.owner.chest.x) * 0.036, (hk.py - hk.owner.chest.y) * 0.036 - 0.2);
  }

  // Bom Hạt Nhân
  if (nukeBomb) {
    if (nukeBomb.delay > 0) nukeBomb.delay -= dt;
    else {
      nukeBomb.vy += 0.45; nukeBomb.y += nukeBomb.vy;
      if (isVoidMap && nukeBomb.y > H + 40) { nukeBomb = null; }
      else if (!isVoidMap && nukeBomb.y >= FLOOR - 24) {
        playSFX('nuke'); flashAlpha = 0.95; shake = 35;
        addDecal(nukeBomb.x, FLOOR - 2, 'scorch', 120); spawnRing(nukeBomb.x, FLOOR - 20, '#fde047', 420, 18);
        spawnParts(nukeBomb.x, FLOOR - 30, '#f97316', 70, 18, 55, 7); spawnPopup(W / 2, H / 2 - 40, 'BOOM ☢', '#fef08a', 42);
        for (const f of fighters) {
          const immune = f.invulnTimer > 0 || (f.godActive && f.godInvulnPhase) || (f.trueGodActive && f.trueGodInvulnPhase) || f.shieldTimer > 0;
          if (!f.dead && !immune) {
            f.lastAttackerId = nukeBomb.owner ? nukeBomb.owner.id : -1;
            f.parts.torso.hp = 0; f.pixelHp = 0; f.hp = 0; f.blackBlood = 0; checkDeathOrAnime(f);
          }
        }
        for (const dr of dragons) if (!dr.dead) dr.takeDamage(99999, nukeBomb.owner, dr.x, dr.y, true);
        for (const p of Registry.getActivePets()) {
          if (!p.dead && typeof p.takeDamage === 'function') p.takeDamage(99999, nukeBomb.owner, p.x, p.y, true);
        }
        nukeBomb = null;
      }
    }
  }

  for (let i = gunBarrages.length - 1; i >= 0; i--) {
    const gb = gunBarrages[i]; gb.timer -= dt; gb.tick -= dt;
    if (gb.owner.dead || gb.timer <= 0 || !gb.target) { gunBarrages.splice(i, 1); continue; }
    if (gb.target.isDragonProxy && gb.target.dragonRef && !gb.target.dragonRef.dead) {
      gb.target.chest.x = gb.target.dragonRef.x;
      gb.target.chest.y = gb.target.dragonRef.y - 16;
    } else if (gb.target.dead || (gb.target.isDragonProxy && (!gb.target.dragonRef || gb.target.dragonRef.dead))) {
      gb.target = fighters.find(f => !f.dead && f !== gb.owner && !Registry.isFriendly(gb.owner, f)) || null;
      if (!gb.target) { gunBarrages.splice(i, 1); continue; }
    }
    if (gb.tick <= 0) {
      gb.tick = 0.095; const idx = Math.floor(Math.random() * 10), a = -Math.PI * 0.82 + idx * 0.18;
      const gx = gb.owner.chest.x - gb.owner.facing * 34 + Math.cos(a) * 46, gy = gb.owner.chest.y - 28 + Math.sin(a) * 54;
      const aim = Math.atan2(gb.target.chest.y - gy, gb.target.chest.x - gx) + rand(-0.07, 0.07);
      projectiles.push({ kind: 'bullet', x: gx, y: gy, vx: Math.cos(aim) * 24, vy: Math.sin(aim) * 24, owner: gb.owner, life: 1.4, color: '#fef08a', r: 4, dmg: gb.owner.stat('damage') * 0.65 });
      playSFX('gun');
    }
  }

  // Gai đất & Gai Băng
  for (let i = spikes.length - 1; i >= 0; i--) {
    const sp = spikes[i]; if (sp.delay > 0) { sp.delay -= dt; continue; }
    if (isGravityRoom) { sp.y += 8; if (sp.y > H + 60) { spikes.splice(i, 1); continue; } }
    sp.life -= dt; sp.h += (sp.targetH - sp.h) * 0.35;
    if (sp.ice) for (const h of hazards) if (h.kind === 'firePuddle' && Math.abs(h.x - sp.x) < 42) { h.kind = 'glue'; h.life = Math.min(h.life, 4); }
    for (const f of fighters) {
      if (f !== sp.owner && !Registry.isFriendly(sp.owner, f) && !f.dead && !sp.hitSet.has(f.id) && Math.abs(f.hip.x - sp.x) < 22 && f.hip.y > sp.y - sp.h - 28) {
        sp.hitSet.add(f.id);
        if (dealDamage(sp.owner, f, sp.owner.stat('damage') * 1.15, sp.x, sp.y - sp.h, 0, -14, true, sp.ice ? 'dragonIce' : 'hit', sp.ice ? 'ĐÓNG BĂNG!' : 'XUYÊN!', 'lLeg', false, false, false, false, !!sp.ice) && sp.ice && !isGodLike(f) && !f.dead) f.freezeTimer = Math.max(f.freezeTimer, 1.0);
      }
    }
    if (sp.life <= 0) spikes.splice(i, 1);
  }
  for (let i = floorCracks.length - 1; i >= 0; i--) { floorCracks[i].life -= dt; if (floorCracks[i].life <= 0) floorCracks.splice(i, 1); }
  for (let i = hazards.length - 1; i >= 0; i--) {
    const h = hazards[i]; h.life -= dt;
    if (isGravityRoom) { h.y += 6; if (h.y > H + 20) { hazards.splice(i, 1); continue; } }
    if (h.kind === 'firePuddle' && Math.random() < 0.45) spawnParts(h.x + rand(-28, 28), h.y - 4, Math.random() < 0.5 ? '#f97316' : '#fde047', 1, 2.5, 14, 3.6);
    if (h.life <= 0) hazards.splice(i, 1);
  }

  if (matchConfig.dropWeapons && droppedWeapons.length < 3 && !isGravityRoom) {
    dropSpawnTimer -= dt;
    if (dropSpawnTimer <= 0) {
      dropSpawnTimer = rand(9, 14);
      const wp = WEAPONS.filter(w => w.id !== 'none' && w.id !== 'nuke' && w.id !== 'giftBox' && !w.divine);
      const w = wp[Math.floor(Math.random() * wp.length)];
      droppedWeapons.push({ id: w.id, x: rand(WALL_L + 80, WALL_R - 80), y: CEIL + 40, vx: rand(-2, 2), vy: 0, rot: rand(0, 6), vrot: rand(-0.1, 0.1), pickupCd: 0.4, grounded: false });
    }
  }
  for (let i = droppedWeapons.length - 1; i >= 0; i--) {
    const dw = droppedWeapons[i]; dw.pickupCd = Math.max(0, dw.pickupCd - dt);
    dw.vy += (isGravityRoom ? 0.35 : grav * 0.85); dw.x += dw.vx; dw.y += dw.vy; dw.rot += dw.vrot; dw.vx *= 0.96; dw.vrot *= 0.96;
    if (isGravityRoom || isVoidMap) { if (dw.y > H + 40) { droppedWeapons.splice(i, 1); continue; } }
    const sy = getSurf(dw.x, dw.y);
    if (dw.y > sy - 8) { dw.y = sy - 8; dw.vy = -dw.vy * 0.3; dw.vx *= 0.78; dw.vrot *= 0.75; dw.grounded = true; } else dw.grounded = false;
    if (!isWindmillMap) dw.x = clamp(dw.x, WALL_L + 16, WALL_R - 16);
  }

  if (timeStopTimer <= 0) {
    for (let i = projectiles.length - 1; i >= 0; i--) {
      const pr = projectiles[i]; pr.life -= dt;
      if (['arrow', 'spit', 'glue', 'slipper', 'darkOrb'].includes(pr.kind)) pr.vy += grav * (pr.kind === 'darkOrb' ? 0.18 : 0.35);

      // v13: Đạn đuổi (Thánh Tiễn & Vạn Kiếm Quy Tông của Chân Thần)
      if (pr.homing && pr.target) {
        if (pr.target.isDragonProxy) {
          const ref = pr.target.dragonRef;
          if (!ref || ref.dead) pr.target = null;
          else { pr.target.chest.x = ref.x; pr.target.chest.y = ref.y - 16; pr.target.dead = false; }
        } else if (Registry.isFriendly(pr.owner, pr.target) || pr.target.dead) {
          pr.target = fighters.find(f => !f.dead && f !== pr.owner && !Registry.isFriendly(pr.owner, f)) || null;
        }
      }
      if (pr.homing && pr.target && !pr.target.dead) {
        const sp = Math.hypot(pr.vx, pr.vy) || 18;
        const ta = Math.atan2(pr.target.chest.y - pr.y, pr.target.chest.x - pr.x);
        const ca = Math.atan2(pr.vy, pr.vx);
        let diff = ta - ca;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        const na = ca + clamp(diff, -0.14, 0.14);
        pr.vx = Math.cos(na) * sp; pr.vy = Math.sin(na) * sp;
        if (pr.kind === 'godWeapon' && pr.sub !== 'shuriken') pr.rot = na;
      }

      pr.x += pr.vx; pr.y += pr.vy;

      if (((pr.kind === 'flame' && Math.random() < 0.25) || pr.kind === 'fireball' || pr.kind === 'meteor' || pr.fireBurn || (pr.kind === 'dragonMeteor' && pr.elem === 'fire'))) igniteWebsAndCocoonsAt(pr.x, pr.y, pr.r + 16, pr.owner);
      if (pr.kind === 'rocket' && Math.random() < 0.75) spawnParts(pr.x, pr.y, '#fb923c', 1, 2.6, 16, 4.2);
      if (pr.kind === 'darkOrb' && Math.random() < 0.65) spawnParts(pr.x, pr.y, '#a855f7', 1, 2.2, 14, 3.6);
      if (pr.trail) { pr.trail.push({ x: pr.x, y: pr.y }); if (pr.trail.length > 7) pr.trail.shift(); }
      if (pr.kind === 'slipper' || pr.kind === 'shuriken' || (pr.kind === 'godWeapon' && pr.sub === 'shuriken')) pr.rot = (pr.rot || 0) + 0.42;

      const surf = getSurf(pr.x, pr.y - pr.vy);
      const hitFloor = !isGravityRoom && surf <= FLOOR + 12 && pr.y >= surf - 4;
      const hw = (!isWindmillMap && (pr.x < WALL_L || pr.x > WALL_R)) || hitFloor;
      let rm = pr.life <= 0 || hw || pr.y > H + 80 || pr.x < WALL_L - 120 || pr.x > WALL_R + 120 || (pr.y < CEIL && pr.kind !== 'godWeapon' && pr.kind !== 'meteor');

      if (pr.kind === 'darkOrb' && (hitFloor || hw)) { spawnDarkDome(pr.x, Math.min(pr.y, surf), pr.owner); projectiles.splice(i, 1); continue; }
      if (pr.kind === 'dragonMeteor' && (hitFloor || hw)) {
        const ey = hitFloor ? surf - 6 : pr.y, col = pr.elem === 'fire' ? '#f97316' : '#38bdf8';
        const hit = explodeAt(pr.x, ey, pr.owner, 145, pr.dmg, 18, col, pr.elem === 'fire');
        for (const f of hit) if (!f.dead && !isGodLike(f)) { if (pr.elem === 'fire') { f.burnTimer = Math.max(f.burnTimer, 3.8); f.burnOwner = pr.owner; } else f.freezeTimer = Math.max(f.freezeTimer, 1.9); }
        projectiles.splice(i, 1); continue;
      }
      if ((pr.kind === 'rocket' || pr.kind === 'fireball') && hw) {
        const ey = hitFloor ? surf - 6 : pr.y;
        explodeAt(pr.x, ey, pr.owner, pr.kind === 'rocket' ? 130 : 84, pr.dmg, 16, '#fb923c', true);
        projectiles.splice(i, 1);
        continue;
      }
      if (pr.kind === 'glue' && hitFloor) { hazards.push({ kind: 'glue', x: pr.x, y: surf - 3, life: 11 }); rm = true; }
      if (pr.kind === 'meteor' && hitFloor) { explodeAt(pr.x, surf - 6, pr.owner, 108, pr.dmg, 16, '#f97316', true); rm = true; }
      if (pr.kind === 'godWeapon' && pr.y >= FLOOR - 6 && !isGravityRoom) { spawnSparks(pr.x, FLOOR - 4, 0, -1, '#fef08a', 6, 8); addDecal(pr.x, FLOOR - 1, 'crack', 14); rm = true; }

      for (const coc of cocoons) if (coc.owner !== pr.owner && !Registry.isFriendly(coc.owner, pr.owner) && dist(pr.x, pr.y, coc.x, coc.y) < 34 + pr.r) { coc.hitCount += (pr.kind === 'rocket' || pr.kind === 'meteor' || pr.big) ? 5 : 1; spawnParts(pr.x, pr.y, '#f8fafc', 4, 4, 12, 2.5); if (pr.kind === 'flame' || pr.kind === 'fireball' || pr.kind === 'meteor') igniteWebsAndCocoonsAt(coc.x, coc.y, 40, pr.owner); rm = true; break; }

      let hitDragon = false;
      if (!rm) {
        for (const dr of dragons) if (!dr.dead && dr.owner !== pr.owner && !Registry.isFriendly(pr.owner, dr.owner) && (dist(pr.x, pr.y, dr.x, dr.y) < 82 + pr.r || dist(pr.x, pr.y, dr.headX, dr.headY) < 48 + pr.r)) {
          if (pr.kind === 'darkOrb') spawnDarkDome(dr.x, dr.y, pr.owner);
          else if (pr.kind === 'divineArrow') dr.takeDamage(dr.maxHp * (pr.isCritArrow ? 0.10 : 0.05), pr.owner, pr.x, pr.y, true);
          else if (pr.kind === 'rocket' || pr.kind === 'fireball' || pr.kind === 'meteor' || pr.kind === 'dragonMeteor') explodeAt(pr.x, pr.y, pr.owner, 115, pr.dmg, 14, pr.color, pr.kind !== 'dragonMeteor' || pr.elem === 'fire');
          else dr.takeDamage(pr.dmg, pr.owner, pr.x, pr.y, pr.kind !== 'glue' && pr.kind !== 'spit');
          hitDragon = true; rm = true; break;
        }
        if (!hitDragon) {
          for (const pt of Registry.getActivePets()) {
            if (!pt.dead && pt.owner !== pr.owner && !Registry.isFriendly(pr.owner, pt.owner) && (dist(pr.x, pr.y, pt.x, pt.y) < (pt.hitR || 68) + pr.r || dist(pr.x, pr.y, pt.headX, pt.headY) < 42 + pr.r)) {
              if (pr.kind === 'darkOrb') spawnDarkDome(pt.x, pt.y, pr.owner);
              else if (pr.kind === 'divineArrow' && typeof pt.takeDamage === 'function') pt.takeDamage(pt.maxHp * (pr.isCritArrow ? 0.10 : 0.05), pr.owner, pr.x, pr.y, true);
              else if (pr.kind === 'rocket' || pr.kind === 'fireball' || pr.kind === 'meteor' || pr.kind === 'dragonMeteor') explodeAt(pr.x, pr.y, pr.owner, 115, pr.dmg, 14, pr.color, pr.kind !== 'dragonMeteor' || pr.elem === 'fire');
              else if (typeof pt.takeDamage === 'function') pt.takeDamage(pr.dmg, pr.owner, pr.x, pr.y, pr.kind !== 'glue' && pr.kind !== 'spit');
              hitDragon = true; rm = true; break;
            }
          }
        }
      }

      if (!hitDragon && !rm) {
        for (const f of fighters) {
          if (f === pr.owner || f.dead || Registry.isFriendly(pr.owner, f)) continue;
          // v13: Thánh Kiếm đỡ toàn bộ đòn tầm xa / vật rơi (trừ đòn xuyên mọi thứ)
          const isHolyBlock = f.weaponId === 'holySword' && f.canUse('rArm') && f.absoluteStunTimer <= 0 && !f.bloodGodActive;
          const mirrorHit = !f.bloodGodActive && (f.weaponId === 'mirror' || isHolyBlock || (f.weaponId === 'pan' && f.isAttackActive()));
          const blockR = isHolyBlock ? 78 * f.scale : 42;
          if ((isHolyBlock && dist(pr.x, pr.y, f.chest.x, f.chest.y) < blockR) || (pr.kind !== 'divineArrow' && ((f.shieldTimer > 0 && dist(pr.x, pr.y, f.chest.x, f.chest.y) < 58 * f.scale) || (mirrorHit && dist(pr.x, pr.y, f.rHand.x, f.rHand.y) < blockR)))) {
            const prevOwner = pr.owner;
            VFX.skill('reflection', { x: f.rHand.x, y: f.rHand.y, dir: -f.facing, scale: f.scale });
            pr.vx = -pr.vx * 1.2; pr.vy = -pr.vy * 1.1; pr.owner = f;
            if (pr.homing) pr.target = (prevOwner && !prevOwner.dead) ? prevOwner : fighters.find(o => o !== f && !o.dead && !Registry.isFriendly(f, o));
            spawnPopup(f.rHand.x, f.rHand.y - 24, isHolyBlock ? 'THÁNH KIẾM ĐỠ!' : (f.weaponId === 'mirror' ? 'GƯƠNG PHẢN!' : 'PHẢN ĐÒN!'), isHolyBlock ? '#fef08a' : '#7dd3fc', 12);
            playSFX(f.weaponId === 'pan' ? 'pan' : 'parry'); continue;
          }
          if (dist(pr.x, pr.y, f.chest.x, f.chest.y) < 24 * f.scale + pr.r || dist(pr.x, pr.y, f.head.x, f.head.y) < f.head.r + pr.r) {
            // v13: Thánh Tiễn 5% thường / 10% crit, ghim tường 1s, đi qua Thánh Thuẫn & dealDamage
            if (pr.kind === 'divineArrow') {
              const pct = pr.isCritArrow ? 0.10 : 0.05;
              if (f.weaponId === 'divineShield' && f.divineShieldActive) {
                if (pr.isCritArrow) {
                  f.divineShieldActive = false; f.divineShieldRegen = 5.0;
                  spawnArmorShards(f.chest.x, f.chest.y, '#facc15', 14);
                  spawnPopup(f.head.x, f.head.y - 30, 'VỠ THÁNH THUẪN (CRIT 10%)!', '#fca5a5', 15);
                  playSFX('armorBreak');
                } else {
                  spawnRing(f.chest.x, f.chest.y, '#fde047', 58, 5);
                  spawnPopup(f.head.x, f.head.y - 24, 'THÁNH THUẪN CHẶN 5%!', '#fde047', 12);
                  playSFX('block');
                }
              } else if (dealDamage(pr.owner, f, 1, pr.x, pr.y, Math.sign(pr.vx) * 6, -2, pr.isCritArrow, 'divineHit', pr.isCritArrow ? 'THÁNH TIỄN CRIT (-10%)!' : 'THÁNH TIỄN (-5%)!', null, true, false, true, !!pr.isCritArrow)) {
                for (const p of Object.values(f.parts)) p.hp = Math.max(0, p.hp - p.max * pct);
                if (f.pixelTimer > 0) { f.pixelHp = Math.max(0, f.pixelHp - f.pixelMax * pct); f.hp = Math.max(0, Math.round(f.pixelHp)); }
                else f.hp = Math.max(0, Math.round(f.totalHp()));
                const lostHp = Math.max(1, f.totalMaxHp() * pct);
                if (pr.owner && pr.owner.matchStats) pr.owner.matchStats.dmgDealt += Math.max(0, lostHp - 1);
                if (f.matchStats) f.matchStats.dmgTaken += Math.max(0, lostHp - 1);
                spawnDmg(pr.x, pr.y - 12, lostHp, '#fef08a', !!pr.isCritArrow);
                const dir = Math.sign(pr.vx) || 1;
                if (!isWindmillMap && !isGodLike(f)) {
                  f.pinnedWallTimer = 1.0; f.pinnedWallDir = dir;
                  f.pinnedWallX = dir === 1 ? WALL_R - 28 * f.scale : WALL_L + 28 * f.scale;
                  f.pinnedWallY = clamp(f.hip.y, CEIL + 70, FLOOR - 65);
                }
                checkDeathOrAnime(f);
              }
            } else if (pr.kind === 'darkOrb') spawnDarkDome(f.hip.x, f.hip.y, pr.owner);
            else if (pr.kind === 'dragonMeteor') {
              const hit = explodeAt(pr.x, pr.y, pr.owner, 145, pr.dmg, 18, pr.elem === 'fire' ? '#f97316' : '#38bdf8', pr.elem === 'fire');
              for (const victim of hit) if (!isGodLike(victim) && !victim.dead) {
                if (pr.elem === 'fire') { victim.burnTimer = Math.max(victim.burnTimer, 3.8); victim.burnOwner = pr.owner; }
                else victim.freezeTimer = Math.max(victim.freezeTimer, 1.9);
              }
            } else if (pr.kind === 'rocket' || pr.kind === 'fireball' || pr.kind === 'meteor') {
              explodeAt(pr.x, pr.y, pr.owner, pr.kind === 'meteor' ? 108 : (pr.kind === 'rocket' ? 130 : 88), pr.dmg, 16, '#fb923c', true);
            } else if (pr.kind === 'dkWave') {
              if (dealDamage(pr.owner, f, pr.dmg, pr.x, pr.y, Math.sign(pr.vx) * 14, -5, true, 'laser', 'XÉ XÁC!', 'torso', false, false, true) && !f.dead) {
                for (const p of Object.values(f.parts)) p.hp = Math.max(1, p.hp - pr.dmg * 0.55);
                f.hp = Math.max(1, Math.round(f.totalHp()));
              }
            } else if (pr.kind === 'shrinkRay') {
              const pk = guessHitPart(f, pr.x, pr.y);
              if (dealDamage(pr.owner, f, pr.dmg, pr.x, pr.y, Math.sign(pr.vx) * 3, -1, false, 'repulsor', null, pk, false) && !f.dead && !f.parts[pk].shrunk && !isGodLike(f)) { f.parts[pk].shrunk = true; f.updateBoneLens(); spawnRing(pr.x, pr.y, '#e879f9', 46, 4); spawnPopup(pr.x, pr.y - 16, `THU NHỎ ${PART_LABELS[pk].toUpperCase()}!`, '#e879f9', 12); }
            } else if (pr.kind === 'spit') {
              if (dealDamage(pr.owner, f, 1, pr.x, pr.y, Math.sign(pr.vx) * 2.5, -1, false, 'spit', 'MÙ 6s (-45%)!', 'head', false) && !isGodLike(f) && !f.dead) f.spitBlindTimer = 6.0;
            } else if (pr.kind === 'flame') {
              if (dealDamage(pr.owner, f, pr.dmg, pr.x, pr.y, pr.vx * 0.15, -0.5, false, 'flame', null, null, false, false, false, false, false, false) && !isGodLike(f) && !f.dead) { f.burnTimer = 2.5; f.burnOwner = pr.owner; }
            } else if (pr.kind === 'slipper') dealDamage(pr.owner, f, pr.dmg, pr.x, pr.y, Math.sign(pr.vx) * 14, -5, true, 'slipper', 'BẸP!', 'head', true);
            else if (pr.kind === 'glue' && !isGravityRoom) hazards.push({ kind: 'glue', x: pr.x, y: FLOOR - 3, life: 11 });
            else dealDamage(pr.owner, f, pr.dmg, pr.x, pr.y, Math.sign(pr.vx) * 8, pr.kind === 'godWeapon' ? 6 : -2, pr.kind === 'arrow' || !!pr.big || pr.kind === 'godWeapon' || !!pr.assassinShot, 'hit', pr.big ? 'CẮT!' : (pr.assassinShot ? 'CHÍ MẠNG!' : null), pr.assassinShot ? 'head' : null, true, false, false, !!pr.assassinShot);
            rm = true; break;
          }
        }
      }
      if (rm) projectiles.splice(i, 1);
    }
    updateV10Objects(dt, grav);
  }

  // Hố đen giữa sàn đấu
  for (let i = blackholes.length - 1; i >= 0; i--) {
    const bh = blackholes[i]; bh.life -= dt; bh.r = 22 + Math.sin(simTime * 22) * 6;
    const pullObj = (x, y, strength) => { const dx = bh.x - x, dy = bh.y - y, d = Math.hypot(dx, dy) || 1; return [(dx / d) * strength, (dy / d) * strength]; };
    for (const f of fighters) if (!f.dead && !f.ridingDragon && !Registry.isFriendly(bh.owner, f)) { const [px, py] = pullObj(f.hip.x, f.hip.y, 1.55); for (const n of f.nodes) addV(n, px, py); if (!isGodLike(f)) f.stun = Math.max(f.stun, 0.12); }
    for (const dw of droppedWeapons) { const [px, py] = pullObj(dw.x, dw.y, 1.6); dw.vx += px; dw.vy += py; dw.vrot += 0.04; }
    for (const h of hazards) { const [px, py] = pullObj(h.x, h.y, 1.5); h.x += px * 3; h.y += py * 3; }
    for (const pr of projectiles) { const [px, py] = pullObj(pr.x, pr.y, 1.4); pr.vx += px; pr.vy += py; }
    for (const sn of snakes) { const [px, py] = pullObj(sn.x, sn.y, 1.8); sn.x += px * 4; sn.y += py * 4; }
    for (const m of miniSoldiers) { const [px, py] = pullObj(m.x, m.y, 1.6); m.x += px * 3; m.y += py * 3; }
    if (bh.life <= 0) { explodeAt(bh.x, bh.y, bh.owner, 240, bh.owner.stat('damage') * 1.75, 26, '#a855f7'); blackholes.splice(i, 1); }
  }

  // Lốc gió / Lốc lửa
  for (let i = tornadoes.length - 1; i >= 0; i--) {
    const tn = tornadoes[i]; tn.life -= dt; tn.x += tn.vx; tn.tick -= dt;
    if (tn.x < WALL_L + 40 || tn.x > WALL_R - 40) tn.vx *= -1;
    if (!tn.fire) {
      if (hazards.some(h => h.kind === 'firePuddle' && Math.abs(h.x - tn.x) < 75)) { tn.fire = true; spawnPopup(tn.x, tn.y - 90, 'LỐC LỬA!!', '#fb923c', 17); }
    }
    for (const f of fighters) if (f !== tn.owner && !f.dead && !f.ridingDragon && !Registry.isFriendly(tn.owner, f) && Math.abs(f.hip.x - tn.x) < 82) {
      if (f.burnTimer > 0 && !tn.fire) { tn.fire = true; spawnPopup(tn.x, tn.y - 90, 'LỐC LỬA!!', '#fb923c', 17); }
      for (const n of f.nodes) addV(n, rand(-2.2, 2.2), -1.85);
      if (!isGodLike(f)) f.stun = Math.max(f.stun, 0.12);
      if (tn.tick <= 0) {
        if (tn.fire && !isGodLike(f)) { f.burnTimer = Math.max(f.burnTimer, 1.5); f.burnOwner = tn.owner; }
        dealDamage(tn.owner, f, tn.fire ? 6.5 : 3.5, f.chest.x, f.chest.y, rand(-3, 3), -2, false, tn.fire ? 'flame' : 'hit', null, 'torso', false, false, false, false, false, true);
      }
    }
    if (tn.fire) igniteWebsAndCocoonsAt(tn.x, tn.y - 120, 95, tn.owner);
    if (tn.tick <= 0) tn.tick = 0.28;
    for (const dw of droppedWeapons) if (Math.abs(dw.x - tn.x) < 88) { dw.vy -= 1.6; dw.vx += (tn.x - dw.x) * 0.06; dw.vrot += 0.05; }
    for (const pr of projectiles) if (Math.abs(pr.x - tn.x) < 88) { pr.vx += (tn.x - pr.x) * 0.08 + rand(-1.5, 1.5); pr.vy -= 0.7; }
    for (const sn of snakes) if (Math.abs(sn.x - tn.x) < 88) { sn.vy -= 1.4; sn.x += (tn.x - sn.x) * 0.08; }
    for (const m of miniSoldiers) if (Math.abs(m.x - tn.x) < 88) { m.x += (tn.x - m.x) * 0.08; }
    for (const h of hazards) if (h.kind === 'banana' && Math.abs(h.x - tn.x) < 88) { h.x += tn.vx * 1.1; }
    if (tn.life <= 0) tornadoes.splice(i, 1);
  }

  for (let i = beams.length - 1; i >= 0; i--) { beams[i].life -= dt; if (beams[i].life <= 0) beams.splice(i, 1); }
  for (let i = lightnings.length - 1; i >= 0; i--) { lightnings[i].life -= dt; if (lightnings[i].life <= 0) lightnings.splice(i, 1); }
  for (let i = afterimages.length - 1; i >= 0; i--) {
    afterimages[i].alpha -= 0.085;
    if (afterimages[i].alpha <= 0) {
      freeAfterimage(afterimages[i]);
      afterimages[i] = afterimages[afterimages.length - 1];
      afterimages.pop();
    }
  }
  for (let i = rings.length - 1; i >= 0; i--) { rings[i].life -= 0.06; rings[i].r = rings[i].maxR * (1 - rings[i].life * rings[i].life); if (rings[i].life <= 0) rings.splice(i, 1); }
  for (let i = particles.length - 1; i >= 0; i--) {
    const p = particles[i]; p.x += p.vx; p.y += p.vy; p.vx *= p.drag; p.vy *= p.drag; p.vy += p.grav; p.life--;
    if (p.life <= 0) {
      freeParticle(p);
      particles[i] = particles[particles.length - 1];
      particles.pop();
    }
  }
  for (let i = floatingTexts.length - 1; i >= 0; i--) {
    const ft = floatingTexts[i]; ft.x += ft.vx; ft.y += ft.vy; ft.vy *= 0.94; ft.life -= ft.isPopup ? 0.022 : 0.028;
    if (ft.life <= 0) {
      freeFT(ft);
      floatingTexts[i] = floatingTexts[floatingTexts.length - 1];
      floatingTexts.pop();
    }
  }
  
  // Fix v14: Cập nhật flyingArmor (Iron Man lắp giáp) & armorShards (mảnh vỡ rơi vật lý)
for (let i = flyingArmor.length - 1; i >= 0; i--) {
  const fa = flyingArmor[i];
  if (!fa.fighter || fa.fighter.dead) { flyingArmor.splice(i, 1); continue; }
  if (fa.delay > 0) { fa.delay -= dt; continue; }
  const anc = fa.fighter.partAnchor(fa.part);
  fa.x += (anc.x - fa.x) * 0.24;
  fa.y += (anc.y - fa.y) * 0.24;
  fa.rot *= 0.80;
  if (dist(fa.x, fa.y, anc.x, anc.y) < 12) {
    if (fa.fighter.armor[fa.part]) fa.fighter.armor[fa.part].assembled = true;
    spawnSparks(anc.x, anc.y, 0, -1, '#fde047', 6, 7);
    playSFX('armor');
    flyingArmor.splice(i, 1);
  }
}
for (let i = armorShards.length - 1; i >= 0; i--) {
  const sh = armorShards[i];
  sh.life -= dt * 1.1;
  sh.vy += (isGravityRoom ? 0.04 : grav * 0.65);
  sh.x += sh.vx; sh.y += sh.vy; sh.rot += sh.vr;
  sh.vx *= 0.985;
  if (!isVoidMap && !isGravityRoom) {
    const sy = getSurf(sh.x, sh.y);
    if (sh.y > sy - 3) { sh.y = sy - 3; sh.vy = -sh.vy * 0.38; sh.vx *= 0.72; sh.vr *= 0.7; }
  }
  if (sh.life <= 0 || sh.y > H + 50) armorShards.splice(i, 1);
}
Registry.runUpdateWorld(dt, grav);

  shake *= 0.85; if (shake < 0.2) shake = 0; flashAlpha *= 0.86;
}
