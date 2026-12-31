'use strict';

// ==========================================================
// SKILLS.JS - KỸ NĂNG, ĐÒN ĐÁNH, SÁT THƯƠNG & CHIẾN ĐẤU (v13)
// ==========================================================

function throwDarkSphere(owner, tx, ty) {
  const a = Math.atan2(ty - owner.rHand.y, tx - owner.rHand.x);
  projectiles.push({
    kind: 'darkOrb', x: owner.rHand.x + Math.cos(a) * 16, y: owner.rHand.y + Math.sin(a) * 16,
    vx: Math.cos(a) * 14.5, vy: Math.sin(a) * 14.5 - 1.5, owner, life: 2.6, color: '#7e22ce', r: 12, dmg: 6, trail: [],
  });
  playSFX('darkOrb');
  spawnPopup(owner.head.x, owner.head.y - 26, 'HẮC CẦU!', '#c084fc', 15);
}

function spawnDarkDome(x, y, owner) {
  const gx = clamp(x, WALL_L + 130, WALL_R - 130);
  const gy = isGravityRoom ? clamp(y, CEIL + 160, FLOOR - 90) : Math.min(FLOOR, getSurf(gx, y));
  darkSpheres.push({ x: gx, y: gy, r: 26, targetR: 185, life: 5.0, maxLife: 5.0, owner, tick: 0.14 });
  playSFX('darkOrb'); shake = Math.max(shake, 14);
  spawnRing(gx, gy, '#9333ea', 195, 8);
  spawnParts(gx, gy - 12, '#581c87', 24, 11, 26, 4.5);
}

function igniteWebsAndCocoonsAt(x, y, radius, owner) {
  for (const w of spiderWebs) {
    if (w.burning) continue;
    if (distToSeg(x, y, w.x, w.y1, w.x + Math.sin(w.sway) * 14, w.y2) < radius) {
      w.burning = true; w.burnProgress = 0; playSFX('flame'); spawnPopup(w.x, clamp(y, w.y1, w.y2), 'CHÁY TƠ!', '#fb923c', 13);
    }
  }
  for (const coc of cocoons) {
    if (!coc.burning && dist(x, y, coc.x, coc.y) < radius + 36) {
      coc.burning = true; coc.burnTimer = 0.65; coc.burnOwner = owner || null;
      playSFX('flame'); spawnPopup(coc.x, coc.y - 26, 'ĐỐT KÉN!', '#fb923c', 14);
    }
  }
  for (const nt of nets) {
    if (!nt.burning && dist(x, y, nt.x, nt.y) < radius + nt.r * 0.7) {
      nt.burning = true; nt.burnTimer = 0.45; playSFX('flame'); spawnPopup(nt.x, nt.y - 20, 'CHÁY LƯỚI!', '#fb923c', 13);
    }
  }
  for (const f of fighters) {
    if (!f.dead && f.netTimer > 0 && dist(x, y, f.hip.x, f.hip.y) < radius + 36) {
      f.netTimer = 0;
      if (!isGodLike(f)) { f.burnTimer = Math.max(f.burnTimer, 2.0); f.burnOwner = owner || null; }
      playSFX('flame');
      spawnPopup(f.head.x, f.head.y - 24, 'CHÁY ĐỨT LƯỚI!', '#fb923c', 14);
    }
  }
  for (const v of vines) {
    if (!v.burning && dist(x, y, v.target.hip.x, v.target.hip.y) < radius + 38) {
      v.burning = true; v.burnTimer = 0.55; v.burnOwner = owner || null;
      playSFX('flame'); spawnPopup(v.target.head.x, v.target.head.y - 24, 'CHÁY DÂY LEO!', '#fb923c', 13);
    }
  }
  for (const h of hazards) {
    if (h.kind === 'glue' && dist(x, y, h.x, h.y) < radius + 42) {
      h.kind = 'firePuddle'; h.life = 5.0; h.owner = owner || null;
      playSFX('flame'); spawnPopup(h.x, h.y - 22, 'CHÁY KEO!', '#fb923c', 13);
    }
  }
  for (const tn of tornadoes) {
    if (!tn.fire && Math.abs(x - tn.x) < radius + 68 && y > FLOOR - 340) {
      tn.fire = true; tn.life = Math.max(tn.life, 2.2);
      playSFX('flame'); spawnPopup(tn.x, tn.y - 90, 'LỐC LỬA!!', '#fb923c', 17);
    }
  }
}

function detonateArmorPiece(f, pk) {
  const ar = f.armor[pk];
  if (!ar || ar.id !== 'timeBombArmor') return;
  ar.id = 'none'; ar.dur = 0;
  const anc = f.partAnchor(pk);
  addDecal(anc.x, FLOOR - 2, 'scorch', 62);
  damageTilesAt(anc.x, anc.y, 120, 1400);
  igniteWebsAndCocoonsAt(anc.x, anc.y, 110, null);
  spawnRing(anc.x, anc.y, '#ef4444', 135, 10);
  spawnParts(anc.x, anc.y, '#f97316', 28, 13, 28, 5);
  playSFX('explode'); shake = Math.max(shake, 18);
  spawnPopup(anc.x, anc.y - 22, 'BÙM HẸN GIỜ!', '#fca5a5', 16);
  for (const o of fighters) {
    if (o.dead) continue;
    const d = dist(anc.x, anc.y, o.hip.x, o.hip.y);
    if (d < 195) {
      const m = 1 - d / 210;
      dealDamage(null, o, 48 * m, o.chest.x, o.chest.y, (o.hip.x >= anc.x ? 1 : -1) * 14 * m, -9 * m, true, 'hit', null, null, false);
    }
  }
}

function guessHitPart(def, ix, iy) {
  const c = [
    ['head', dist(ix, iy, def.head.x, def.head.y)],
    ['torso', dist(ix, iy, def.chest.x, def.chest.y)],
    ['lArm', dist(ix, iy, def.lHand.x, def.lHand.y) + 8],
    ['rArm', dist(ix, iy, def.rHand.x, def.rHand.y) + 8],
    ['lLeg', dist(ix, iy, def.lKnee.x, def.lKnee.y) + 4],
    ['rLeg', dist(ix, iy, def.rKnee.x, def.rKnee.y) + 4],
  ];
  c.sort((a, b) => a[1] - b[1]);
  return c[0][0];
}

function dealDamage(atk, def, rawDmg, ix, iy, kbx, kby, heavy = false, sfx = 'hit', popup = null, forcedPart = null, isPhysical = true, isMeleeBody = false, ignoreArmor = false, forceCrit = false, isIceHit = false, isDot = false, isBloodSkill = false, portalBounce = 0, pierceAll = false) {
  if (!def || def.dead || (atk && atk !== def && Registry.isFriendly(atk, def))) return false;
  if (def.isDragonProxy && def.dragonRef) { def.dragonRef.takeDamage(rawDmg, atk, ix, iy, true); return true; }

  // Hook phase 'pre': Sát Thần / Thằng Hề (Ảo Thuật) / Thần Hủy Diệt (3 Quả Cầu) / Sổ Tử Thần (ngắt viết)
  const dmgCtx = {
    phase: 'pre',
    rawDmg, dmg: rawDmg, ix, iy, kbx, kby, heavy, sfx, popup,
    forcedPart, isPhysical, isMeleeBody, ignoreArmor, forceCrit,
    isIceHit, isDot, isBloodSkill, portalBounce, pierceAll,
    cancel: false,
  };
  if (Registry.runOnIncomingDamage(atk, def, dmgCtx)) return false;
  rawDmg = dmgCtx.rawDmg; kbx = dmgCtx.kbx; kby = dmgCtx.kby;
  heavy = dmgCtx.heavy; sfx = dmgCtx.sfx; popup = dmgCtx.popup;
  forcedPart = dmgCtx.forcedPart; ignoreArmor = dmgCtx.ignoreArmor;
  forceCrit = dmgCtx.forceCrit; pierceAll = dmgCtx.pierceAll;

  // Nghịch Thiên — gạt đòn 0.5s & lao phản công 100% crit (không gạt đòn sát thương chuẩn / DoT)
  if (!pierceAll && !isDot && atk && atk !== def && !atk.dead && !atk.isDragonProxy && def.skills.has('defyHeaven') && def.defyCd <= 0 && def.absoluteStunTimer <= 0 && def.freezeTimer <= 0 && def.netTimer <= 0 && def.vineTimer <= 0 && !def.inCocoon && !def.inIronMaiden && def.pinnedWallTimer <= 0) {
    def.defyCd = 0.5;
    def.defyParryTimer = 0.5;
    def.defyDashTarget = atk;
    def.defyDashTimer = 0.24;
    def.invulnTimer = Math.max(def.invulnTimer, 0.2);
    spawnRing(def.rHand.x, def.rHand.y, '#fef08a', 76, 5);
    spawnSparks(ix, iy, def.facing, -0.5, '#fef08a', 14, 11);
    spawnPopup(def.head.x, def.head.y - 28, def.weakPointReady ? 'NGHỊCH THIÊN — ĐIỂM YẾU!' : 'NGHỊCH THIÊN!', '#fef08a', 15);
    playSFX('parry');
    Registry.runOnBlock(def, atk, 'defy');
    return false;
  }

  // Miễn nhiễm Bất Tử / Thần Nhập Xác
    if (!pierceAll && (def.invulnTimer > 0 || (def.godActive && def.godInvulnPhase))) {
    if (!isDot) spawnPopup(def.head.x, def.head.y - 20, 'BẤT TỬ!', '#fef08a', 12);
    return false;
  }

  // Hiệu ứng Đe Dọa (Ác Thần — tăng 90% né riêng)
  if (!pierceAll && !isDot && def.evilActive && def.evilThreatTimer > 0 && atk && atk !== def && Math.random() < 0.90) {
    if (def.matchStats) def.matchStats.dodges++;
    def.pushAfterimage(0.32);
    spawnPopup(def.head.x, def.head.y - 24, 'ĐE DỌA (NÉ)!', '#c084fc', 12);
    Registry.runOnDodge(def, atk);
    return false;
  }

  // Hư Không Thần: Cổng Đảo Ngược
  if (!pierceAll && def.absoluteStunTimer <= 0 && def.portalGodActive && !isDot && !isBloodSkill && atk && atk !== def && !atk.dead && portalBounce < 1 && def.portalReverseCd <= 0) {
    def.portalReverseCd = 1.5;
    def.portalActiveTimer = 0.45;
    portals.push({ x: ix, y: iy, life: 0.55, maxLife: 0.55, kind: 'in', r: 34, owner: def });
    portals.push({ x: atk.chest.x, y: atk.chest.y, life: 0.60, maxLife: 0.60, kind: 'out', r: 38, owner: def });
    playSFX('portal');
    spawnPopup(def.head.x, def.head.y - 30, 'CỔNG ĐẢO NGƯỢC!', '#7dd3fc', 15);
    dealDamage(def, atk, rawDmg, atk.chest.x, atk.chest.y, -kbx, kby, heavy, 'portal', 'PHẢN HƯ KHÔNG!', null, isPhysical, false, ignoreArmor, forceCrit, isIceHit, false, false, portalBounce + 1);
    return false;
  }

  // Ác Thần xúc tu chắn
  if (!pierceAll && def.absoluteStunTimer <= 0 && !isBloodSkill && def.evilActive && atk && Math.random() < 0.70) {
    const dx = ix - def.chest.x, dy = iy - def.chest.y, l = Math.hypot(dx, dy) || 1;
    def.evilBlockPos.x = def.chest.x + (dx / l) * Math.min(68 * def.scale, l);
    def.evilBlockPos.y = def.chest.y + (dy / l) * Math.min(68 * def.scale, l);
    def.evilBlockTimer = 0.42;
    spawnRing(def.evilBlockPos.x, def.evilBlockPos.y, '#e879f9', 48, 5);
    spawnPopup(def.head.x, def.head.y - 24, 'XÚC TU CHẮN!', '#c084fc', 12); playSFX('block'); Registry.runOnBlock(def, atk, 'evilTentacle'); return false;
  }

  // Thánh Kiếm đỡ
  if (!pierceAll && def.absoluteStunTimer <= 0 && !isBloodSkill && !isDot && def.weaponId === 'holySword' && def.canUse('rArm') && !def.bloodGodActive) {
    const wt = def.getWeaponTip();
    if (wt && distToSeg(ix, iy, wt.baseX, wt.baseY, wt.x, wt.y) < 26) {
      spawnSparks(ix, iy, def.facing, -1, '#fef08a', 12, 10);
      spawnPopup(def.rHand.x, def.rHand.y - 26, 'THÁNH KIẾM ĐỠ!', '#fef08a', 13); playSFX('parry'); Registry.runOnBlock(def, atk, 'holySword'); return false;
    }
  }

  // Khiên năng lượng
  if (!pierceAll && !isBloodSkill && !isDot && def.shieldTimer > 0) {
    spawnRing(def.chest.x, def.chest.y, '#38bdf8', 48, 3); playSFX('block'); Registry.runOnBlock(def, atk, 'shieldTimer'); return false;
  }

  // Cơ chế NÉ THỤ ĐỘNG
  if (!pierceAll && !isDot && !def.dead && atk && atk !== def && def.pinnedWallTimer <= 0 && !def.inIronMaiden && !def.inCocoon && def.freezeTimer <= 0 && def.netTimer <= 0 && def.vineTimer <= 0) {
    const dRate = def.stat('dodgeRate');
    if (Math.random() < dRate / 100) {
      if (def.matchStats) def.matchStats.dodges++;
      const dd = Math.random() < 0.5 ? -1 : 1;
      for (const n of def.nodes) addV(n, dd * 5, -1.5);
      def.pushAfterimage(0.32);
      spawnPopup(def.head.x, def.head.y - 22, def.skills.has('superLuck') ? 'SIÊU MAY MẮN!' : 'NÉ!', '#bae6fd', 12);
      Registry.runOnDodge(def, atk);
      return false;
    }
  }

  if (def.hasCloak() && !isDot) {
    def.armor.torso.dur = 0; def.armor.torso.id = 'none';
    spawnArmorShards(def.chest.x, def.chest.y, '#c084fc', 10);
    spawnPopup(def.head.x, def.head.y - 28, 'LỘ NGUYÊN HÌNH!', '#c084fc', 14); playSFX('armorBreak');
  }

  // Khiên thường chắn
  if (!pierceAll && !isBloodSkill && !ignoreArmor && isPhysical && def.weaponId === 'shield' && def.canUse('rArm') && !def.bloodGodActive && atk) {
    const inFront = def.facing === (atk.hip.x >= def.hip.x ? 1 : -1), inY = Math.abs(iy - def.rHand.y) < 42 * def.scale;
    if (inFront && inY) {
      spawnSparks(def.rHand.x + def.facing * 14, iy, def.facing, 0, '#38bdf8', 10, 9);
      spawnPopup(def.rHand.x, def.rHand.y - 26, 'CHẮN 100%!', '#38bdf8', 12); playSFX('block'); Registry.runOnBlock(def, atk, 'shield'); return false;
    }
  }

  if (!isDot && def.auraFarmTimer > 0) {
    def.auraFarmTimer = 0;
    def.auraSelfDebuffTimer = 10.0;
    spawnPopup(def.head.x, def.head.y - 28, 'PHÁ AURA (-10%/-10%)!', '#fb7185', 14);
  }
  if (!isDot && def.sleepTimer > 0 && !isGodLike(def)) {
    def.sleepPenaltyTimer = 3.0;
    spawnPopup(def.head.x, def.head.y - 24, 'GIẬT MÌNH (-30% CX)!', '#bae6fd', 12);
  }

  let assassinCritChance = -1;
  if (atk && atk.skills.has('assassin') && isMeleeBody) {
    if (atk.assassinBackstabReady) { atk.assassinBackstabReady = false; rawDmg *= 3; forcedPart = 'head'; forceCrit = true; popup = popup || 'ÁM SÁT ×3!'; sfx = 'slashCrit'; }
    else if (atk.assassinStealth) {
      atk.assassinStealth = false; atk.timeSinceHit = 0; forcedPart = 'head'; sfx = 'slashCrit';
      if (atk.weaponId !== 'none') { rawDmg *= 2; forceCrit = true; popup = popup || 'ÁM SÁT ×2!'; }
      else { assassinCritChance = 0.50; popup = popup || 'ĐÁNH LÉN!'; }
    }
  }
  let crit = false;
  if (forceCrit || (atk && atk.weaponId === 'divineSpear')) crit = true;
  else if (assassinCritChance >= 0) crit = Math.random() < assassinCritChance;
  else if (atk && !isDot && Math.random() < (atk.stat('critRate') + (atk.getWeapon().critBonus || 0)) / 100) crit = true;

  // Khiên Thánh Cung — dính 1 đòn bất kỳ là vỡ
  if (!pierceAll && !isBloodSkill && !isDot && def.divineBowShield) {
    def.divineBowShield = false;
    spawnArmorShards(def.chest.x, def.chest.y, '#fef08a', 12);
    spawnPopup(def.head.x, def.head.y - 28, 'VỠ KHIÊN THÁNH CUNG!', '#fde047', 14);
    playSFX('armorBreak');
    Registry.runOnBlock(def, atk, 'divineBowShield');
    return false;
  }

  // Thánh Thuẫn — chặn thường, crit chỉ vỡ khiên
  if (!pierceAll && !isBloodSkill && !isDot && def.weaponId === 'divineShield' && def.divineShieldActive) {
    if (crit) {
      def.divineShieldActive = false;
      def.divineShieldRegen = 5.0;
      spawnArmorShards(def.chest.x, def.chest.y, '#facc15', 14);
      spawnRing(def.chest.x, def.chest.y, '#ef4444', 95, 7);
      spawnPopup(def.head.x, def.head.y - 30, 'VỠ THÁNH THUẪN (5s)!', '#fca5a5', 15);
      playSFX('armorBreak');
    } else {
      spawnRing(def.chest.x, def.chest.y, '#fde047', 58, 5);
      spawnPopup(def.head.x, def.head.y - 24, 'THÁNH THUẪN CHẮN!', '#fde047', 12);
      playSFX('block');
    }
    Registry.runOnBlock(def, atk, 'divineShield');
    return false;
  }

  const pen = atk ? atk.stat('armorPen') : 0;
  const effDef = (ignoreArmor || isBloodSkill || pierceAll) ? 0 : Math.max(0, def.stat('defense') - pen);
  let dmg = rawDmg * (100 / (100 + effDef * 2.4));
  if (!pierceAll && def.evilActive && !isBloodSkill) dmg *= 0.25;
  if (def.cryTimer > 0 && !isGodLike(def)) dmg *= 0.40;
  if (crit) { dmg *= (atk ? atk.stat('critDamage') : 175) / 100; if (atk && atk.matchStats) atk.matchStats.crits++; }

  if (def.freezeTimer > 0 && heavy && !isIceHit && !isDot) {
    def.freezeTimer = 0; dmg *= 1.85; popup = 'VỠ BĂNG!'; sfx = 'shatter';
    spawnArmorShards(def.chest.x, def.chest.y, '#cffafe', 14);
    spawnRing(def.chest.x, def.chest.y, '#67e8f9', 96, 6); shake = Math.max(shake, 14);
  }
  dmg = Math.max(1, dmg);

  // Hiệu ứng Ướt Sũng (Sóng Thần) + hook phase 'scale' (Sát Thần miễn 33/66/100%, ...)
  if (def.wetTimer > 0 && !isDot) dmg *= 2.0;
  dmgCtx.crit = crit;
  dmgCtx.phase = 'scale';
  dmgCtx.dmg = dmg;
  if (Registry.runOnIncomingDamage(atk, def, dmgCtx)) return false;
  dmg = Math.max(0, dmgCtx.dmg);

  const partKey = forcedPart || Registry.runPickHitPart(atk, def, guessHitPart(def, ix, iy));
  if (!ignoreArmor && !isBloodSkill && !pierceAll && !isDot && def.pixelTimer <= 0) {
    const ar = def.armor[partKey], aDef = AMAP[ar.id];
    if (aDef && aDef.id !== 'none' && ar.dur > 0 && ar.assembled && aDef.id !== 'cloak') {
      if (aDef.jetpack && partKey === 'torso' && crit && atk && Math.sign(atk.hip.x - def.hip.x) === -def.facing) {
        def.jetpackBlown = true; def.isJetpackFlying = false; ar.dur = 0; ar.id = 'none';
        const anc = def.partAnchor('torso');
        addDecal(anc.x, FLOOR - 2, 'scorch', 54); spawnRing(anc.x, anc.y, '#f97316', 120, 9);
        spawnArmorShards(anc.x, anc.y, '#334155', 10); spawnParts(anc.x, anc.y, '#f97316', 24, 12, 26, 4.5);
        playSFX('jetpackBlow'); shake = Math.max(shake, 16); popup = 'NỔ BÌNH PHẢN LỰC!';
        if (!Registry.isMinorStunImmune(def)) def.stun = Math.max(def.stun, 0.9);
        for (const n of def.nodes) addV(n, def.facing * 12, 6);
      } else {
        if (aDef.bomb && crit) { ar.crits++; if (ar.crits >= 2) detonateArmorPiece(def, partKey); }
        if (aDef.reflect && isMeleeBody && atk && !atk.dead) {
          const refDmg = Math.max(1, dmg * aDef.reflect);
          if (atk.pixelTimer > 0) { atk.pixelHp = Math.max(1, atk.pixelHp - refDmg); atk.hp = Math.round(atk.pixelHp); }
          else { atk.parts.torso.hp = Math.max(1, atk.parts.torso.hp - refDmg); atk.hp = Math.round(atk.totalHp()); }
          spawnDmg(atk.chest.x, atk.chest.y - 10, refDmg, '#86efac', false);
        }
        if (aDef.bouncy && atk && !atk.dead) {
          const nx = atk.hip.x >= def.hip.x ? 1 : -1;
          for (const n of atk.nodes) {
            addV(n, nx * 26, -8.5);
            if (n.y - n.oy < -8.5) n.oy = n.y + 8.5;
          }
          playSFX('boing'); spawnPopup(atk.head.x, atk.head.y - 24, 'BOING!', '#4ade80', 14);
        }
        ar.dur -= crit ? 1.0 : (sfx === 'chainsaw' ? 0.14 : 0.35);
        if (aDef.absorbPhys && isPhysical) { dmg = 0; spawnSparks(ix, iy, 0, -1, '#7dd3fc', 8, 8); spawnPopup(ix, iy - 14, 'HẤP THỤ!', '#7dd3fc', 11); playSFX('armor'); }
        else { dmg = Math.max(1, dmg * (1 - aDef.dmgRed)); if (sfx !== 'chainsaw') playSFX('armor'); }
        if (ar.dur <= 0 && ar.id !== 'none') {
          if (atk && atk.matchStats) atk.matchStats.armorBreaks++;
          ar.dur = 0; const anc = def.partAnchor(partKey);
          spawnArmorShards(anc.x, anc.y, aDef.color, 9); spawnPopup(anc.x, anc.y - 22, `VỠ ${PART_LABELS[partKey].toUpperCase()}!`, '#fbbf24', 12); playSFX('armorBreak');
          if (aDef.breakShock) {
            spawnRing(anc.x, anc.y, '#38bdf8', 150, 8); shake = Math.max(shake, 14);
            for (const o of fighters) {
              if (o !== def && !o.dead && !Registry.isFriendly(def, o) && dist(anc.x, anc.y, o.hip.x, o.hip.y) < 260) {
                const sd = o.totalMaxHp() * aDef.breakShock;
                if (o.pixelTimer > 0) { o.pixelHp = Math.max(0, o.pixelHp - sd); o.hp = Math.max(0, Math.round(o.pixelHp)); }
                else { o.parts.torso.hp = Math.max(0, o.parts.torso.hp - sd); o.hp = Math.max(0, Math.round(o.totalHp())); }
                o.lastAttackerId = def.id;
                if (def.matchStats) def.matchStats.dmgDealt += sd;
                if (o.matchStats) o.matchStats.dmgTaken += sd;
                spawnDmg(o.chest.x, o.chest.y - 12, sd, '#38bdf8', true); checkDeathOrAnime(o);
              }
            }
          }
          ar.id = 'none';
        }
      }
    }
  }

  if (atk && atk.isSpring()) { kbx *= 2.8; kby = Math.min(kby, -11); playSFX('boing'); }

  const minorImmune = Registry.isMinorStunImmune(def);
  if (dmg > 0) {
    if (atk && atk.matchStats) atk.matchStats.dmgDealt += dmg;
    if (def.matchStats) def.matchStats.dmgTaken += dmg;
    if (atk && atk.demonKingActive && !atk.dead && !isDot) atk.healHp(atk.totalMaxHp() * 0.10, false);

    // Điểm Yếu (Nghịch Thiên đòn thứ 6) — 100% chọc xuyên thủng 1 bộ phận
    if (atk && atk.weakPointReady && !isDot && def.pixelTimer <= 0) {
      atk.weakPointReady = false;
      const intact = PART_KEYS.filter(pk => def.parts[pk].hp > 0);
      const wp = intact.length ? intact[Math.floor(Math.random() * intact.length)] : partKey;
      def.parts[wp].hp = 0; def.parts[wp].broken = true;
      def.hp = Math.max(0, Math.round(def.totalHp()));
      if (atk.matchStats) atk.matchStats.limbsBroken++;
      spawnRing(def.partAnchor(wp).x, def.partAnchor(wp).y, '#ef4444', 110, 8);
      spawnPopup(def.head.x, def.head.y - 34, `XUYÊN THỦNG ${PART_LABELS[wp].toUpperCase()}!`, '#ef4444', 17);
      playSFX('armorBreak');
    }

    let bodyDmg = dmg;
    if (def.bloodGodActive && def.blackBlood > 0) {
      const effCost = dmg * 0.5;
      if (def.blackBlood >= effCost) { def.blackBlood -= effCost; bodyDmg = 0; spawnDmg(ix, iy, dmg, '#f87171', crit); }
      else { const abs = def.blackBlood * 2; def.blackBlood = 0; bodyDmg = Math.max(0, dmg - abs); spawnRing(def.chest.x, def.chest.y, '#991b1b', 95, 6); spawnPopup(def.head.x, def.head.y - 28, 'VỠ MÁU ĐEN!', '#ef4444', 14); }
    }

    if (bodyDmg > 0) {
      if (atk && atk.skills.has('plantMan') && !atk.dead && atk.plantRegenTimer <= 0 && !isDot) { atk.plantRegenTimer = 5.0; atk.plantRegenTick = 0.25; spawnPopup(atk.head.x, atk.head.y - 24, '+20 HP/s', '#4ade80', 12); }
      if (def.unyieldingActive) def.hp -= bodyDmg;
      else if (def.pixelTimer > 0) { def.pixelHp = Math.max(0, def.pixelHp - bodyDmg); def.hp = Math.max(0, Math.round(def.pixelHp)); }
      else {
        const part = def.parts[partKey], hitPct = bodyDmg / Math.max(1, part.max);
        part.hp = Math.max(0, part.hp - bodyDmg); const cumLost = 1 - part.hp / Math.max(1, part.max);
        if (!isGodLike(def)) {
          if (partKey === 'head') { if (!minorImmune) { if (hitPct >= 0.75) { def.stun = Math.max(def.stun, 0.78); part.accPen = Math.max(part.accPen, def.baseStats.accuracy * 0.5); } else if (hitPct >= 0.5) def.stun = Math.max(def.stun, 0.65); else if (hitPct >= 0.25) def.stun = Math.max(def.stun, 0.32); if (!part.c50 && cumLost >= 0.5) { part.c50 = true; def.stun = Math.max(def.stun, 0.4); } if (!part.c75 && cumLost >= 0.75) { part.c75 = true; part.accPen = Math.max(part.accPen, 30); } } }
          else if (partKey === 'lArm' || partKey === 'rArm') {
            if (hitPct >= 0.75) { if (!minorImmune) part.paralyze = 2.8; part.dmgPen = Math.max(part.dmgPen, 0.25); part.atkSpdPen = Math.max(part.atkSpdPen, 0.25); }
            else if (hitPct >= 0.5) { part.atkSpdPen = Math.max(part.atkSpdPen, 0.2); if (partKey === 'rArm' && def.weaponId !== 'none' && !WMAP[def.weaponId].divine && !def.bloodGodActive) { droppedWeapons.push({ id: def.weaponId, x: def.rHand.x, y: def.rHand.y, vx: kbx * 0.5 + rand(-3, 3), vy: -6, rot: 0, vrot: 0.25, pickupCd: 1.2, grounded: false }); def.weaponId = 'none'; def.weaponUpgraded = false; spawnPopup(def.rHand.x, def.rHand.y - 24, 'RƠI VŨ KHÍ!', '#fde047', 12); } }
            if (part.hp <= 0 && !part.broken) { part.broken = true; if (atk && atk.matchStats) atk.matchStats.limbsBroken++; spawnPopup(def.head.x, def.head.y - 28, 'GÃY TAY!', '#ef4444', 13); }
          } else if (partKey === 'lLeg' || partKey === 'rLeg') {
            if (hitPct >= 0.75 && !minorImmune) { def.stun = Math.max(def.stun, 0.48); addV(def.hip, 0, 7); }
            else if (hitPct >= 0.5) { part.spdPen = Math.max(part.spdPen, 0.25); part.jumpPen = 0.35; }
            if (part.hp <= 0 && !part.broken) { part.broken = true; if (atk && atk.matchStats) atk.matchStats.limbsBroken++; spawnPopup(def.head.x, def.head.y - 28, 'GÃY CHÂN!', '#ef4444', 14); }
          } else if (partKey === 'torso') {
            if (hitPct >= 0.75) { part.defPen = 0.35; part.spdPen = 0.25; part.atkSpdPen = 0.25; part.dmgPen = 0.25; }
            else if (hitPct >= 0.5) part.accPen = Math.max(part.accPen, 22);
          }
        }
        def.hp = Math.max(0, Math.round(def.totalHp()));
      }
      spawnDmg(ix, iy, bodyDmg, atk ? atk.accent : '#f8fafc', crit);
      if (bodyDmg > 7 && !isDot) addDecal(ix, iy, 'blood', Math.min(24, 7 + bodyDmg * 0.36));
    }
    if (atk && atk.demonActive && !atk.dead && !isDot) atk.healHp(dmg, false);

    if (def.skills.has('king') && !def.dead && def.kingPillarCd <= 0 && atk && !atk.dead && !isInsideDomain() && !isGravityRoom && !isDot) {
      def.kingPillarCd = 8.5;
      stonePillars.push(
        { x: atk.hip.x - 52, y: FLOOR, h: 0, targetH: 215, w: 54, life: 8.0, owner: def, healTimer: 0.5 },
        { x: atk.hip.x + 52, y: FLOOR, h: 0, targetH: 215, w: 54, life: 8.0, owner: def, healTimer: 1.0 }
      );
      if (!isGodLike(atk) && !Registry.isMinorStunImmune(atk)) atk.stun = Math.max(atk.stun, 1.4);
      addDecal(atk.hip.x, FLOOR - 2, 'crack', 34); spawnParts(atk.hip.x, FLOOR - 6, '#94a3b8', 20, 9, 26, 4.5);
      spawnPopup(def.head.x, def.head.y - 30, 'CỘT ĐẾ VƯƠNG (8s)!', '#fde047', 17);
    }
  }

  def.hurtFlash = 1; def.timeSinceHit = 0; def.assassinStealth = false;
  if (atk) def.lastAttackerId = atk.id;
  if (!isDot) {
    const kbM = 1 - def.stat('kbResist') / 100, tenM = 1 - def.stat('tenacity') / 100;
    if (!isGodLike(def) && !minorImmune && sfx !== 'chainsaw' && sfx !== 'flame') def.stun = Math.max(def.stun, (heavy ? 0.34 : 0.16) * tenM);
    if (!def.ridingDragon) {
      if (timeStopTimer > 0 && timeStopOwner && def !== timeStopOwner && !isGodLike(def)) {
        def.pendingTimeVel.x += kbx * kbM * 0.9;
        def.pendingTimeVel.y += kby * kbM * 0.9;
        if (def.weaponId === 'none') def.pendingTimeVel.y = Math.max(-8.0, def.pendingTimeVel.y);
      } else {
        const hitNode = partKey === 'head' ? def.head
          : (partKey === 'torso' ? def.chest
            : (partKey === 'lArm' ? def.lHand
              : (partKey === 'rArm' ? def.rHand
                : (partKey === 'lLeg' ? def.lFoot
                  : (partKey === 'rLeg' ? def.rFoot : def.chest)))));
        for (const n of def.nodes) {
          addV(n, kbx * kbM * 0.56, kby * kbM * 0.56);
          if (def.weaponId === 'none' && n.y - n.oy < -8.0) n.oy = n.y + 8.0;
        }
        if (hitNode) {
          addV(hitNode, kbx * kbM * 0.85, kby * kbM * 0.65);
          if (def.weaponId === 'none' && hitNode.y - hitNode.oy < -10.5) hitNode.oy = hitNode.y + 10.5;
        }
      }
    }
    if (popup) spawnPopup(def.head.x, def.head.y - 22, popup, '#fde047', heavy ? 15 : 13);
    spawnSparks(ix, iy, kbx >= 0 ? 1 : -1, -0.3, crit ? '#fde047' : (atk ? atk.accent : '#fff'), heavy ? 14 : (sfx === 'chainsaw' ? 4 : 8), heavy ? 10 : 7);
    if (sfx !== 'chainsaw' && sfx !== 'flame') { spawnRing(ix, iy, crit ? '#fde047' : (atk ? atk.accent : '#fff'), heavy ? 60 : 36, heavy ? 5 : 3); hitstop = Math.max(hitstop, heavy ? 0.065 : 0.032); shake = Math.max(shake, heavy ? 10 : 5); }
    if (dmg > 0) playSFX(sfx, heavy ? 1.3 : 0.95);
    if (dmg > 0) def.tryTriggerDragonCall();
  }
  if (dmg > 0) Registry.runOnHit(atk, def, dmg, { ix, iy, heavy, sfx, isMeleeBody, isDot, partKey, crit, ignoreArmor, pierceAll, isBloodSkill });
  checkDeathOrAnime(def, pierceAll);
  return true;
}

function checkWinner() {
  if (typeof TentacleBoss !== 'undefined' && TentacleBoss.matchHadBoss) {
    const anyAliveFighter = fighters.some(f => !f.dead || (!f.voidDead && (f.godWaiting || f.trueGodWaiting || f.evilWaiting || f.bloodGodWaiting || f.portalGodWaiting || Registry.isWaitingRevive(f))));
    const bossAlive = TentacleBoss.isActive();
    if (bossAlive && anyAliveFighter) return;
    if (koTimer <= 0) koTimer = 3;
    if (!bossAlive && anyAliveFighter) { winnerText = '🏆 HẠ GỤC BOSS!'; winnerColor = '#fde047'; }
    else { winnerText = '🥚 BOSS CHIẾN THẮNG!'; winnerColor = '#c084fc'; }
    return;
  }
  const aliveFighters = fighters.filter(f => !f.dead || (!f.voidDead && (f.godWaiting || f.trueGodWaiting || f.evilWaiting || f.bloodGodWaiting || f.portalGodWaiting || Registry.isWaitingRevive(f))));
  const aliveDragons = dragons.filter(d => !d.dead);
  const alivePets = Registry.getActivePets();
  const sideReps = [];
  for (const f of aliveFighters) sideReps.push({ id: f.id, owner: f, name: f.name, color: f.color, isFighter: true });
  for (const d of aliveDragons) if (!aliveFighters.some(f => f.id === (d.owner ? d.owner.id : -1))) sideReps.push({ id: d.owner ? d.owner.id : -d.id, owner: d.owner || d, name: 'DRAGON', color: d.elem === 'fire' ? '#f97316' : '#38bdf8' });
  for (const p of alivePets) if (!aliveFighters.some(f => f.id === (p.owner ? p.owner.id : -1))) sideReps.push({ id: p.owner ? p.owner.id : -9000 - p.id, owner: p.owner || p, name: (p.name || 'PET').toUpperCase(), color: p.barColor || '#fde047' });

  let hasHostile = false;
  for (let i = 0; i < sideReps.length && !hasHostile; i++) {
    for (let j = i + 1; j < sideReps.length; j++) {
      if (sideReps[i].id !== sideReps[j].id && !Registry.isFriendly(sideReps[i].owner, sideReps[j].owner)) {
        hasHostile = true; break;
      }
    }
  }
  if (!hasHostile) {
    if (koTimer <= 0) koTimer = 3;
    const godWinner = fighters.find(f => !f.dead && isGodLike(f));
    const wF = godWinner || fighters.find(f => !f.dead), wD = dragons.find(d => !d.dead), wP = alivePets[0];
    if (!wF && wD) { winnerText = 'DRAGON WIN!'; winnerColor = wD.elem === 'fire' ? '#f97316' : '#38bdf8'; }
    else if (!wF && wP) { winnerText = `${(wP.name || 'PET').toUpperCase()} WIN!`; winnerColor = wP.barColor || '#fde047'; }
    else if (wF) { winnerText = `${wF.name.toUpperCase()} THẮNG!`; winnerColor = wF.color; }
    else { winnerText = 'HÒA!'; winnerColor = '#e2e8f0'; }
  }
}

function checkDeathOrAnime(def, pierceAll = false) {
  if (def.unyieldingActive || (def.godActive && def.godInvulnPhase && !pierceAll) || def.voidDead) return;

  for (const pk of PART_KEYS) {
    if (def.parts[pk].hp <= 0) {
      def.parts[pk].hp = 0;
      def.parts[pk].broken = true;
    }
  }
  def.hp = Math.max(0, Math.round(def.totalHp()));

  const vitalDead = def.pixelTimer > 0 ? (def.pixelHp < 0.5) : (def.parts.head.hp <= 0 || def.parts.torso.hp <= 0 || def.hp <= 0);

  if (vitalDead && !def.dead && def.skills.has('demonKing') && !def.demonKingUsed) {
    def.demonKingUsed = true; def.demonKingActive = true; def.invulnTimer = 2.5;
    def.healAllPartsFull(); def.dkPhase = 'hover'; def.dkTimer = 0.6; def.dkWaveCd = 1.6;
    def.scale = def.calcScale(); def.updateBoneLens();
    queueCam({ type: 'demonKing', fighter: def, timer: 1.5, maxTimer: 1.5 });
    flashAlpha = 0.55; shake = 22; playSFX('demon');
    spawnRing(def.hip.x, def.hip.y, '#9333ea', 220, 12);
    spawnPopup(def.head.x, def.head.y - 36, 'QUỶ VƯƠNG — BẤT TỬ & ×3!', '#e879f9', 22);
    return;
  }

  if (!def.dead && !vitalDead && def.isBelowRatio(0.50) && def.skills.has('demonForm') && !def.demonUsed) {
    def.demonUsed = true; def.demonActive = true; def.healAllPartsFull();
    queueCam({ type: 'demon', fighter: def, timer: 1.45, maxTimer: 1.45 });
    flashAlpha = 0.42; shake = 16; playSFX('demon');
    spawnRing(def.hip.x, def.hip.y, '#ef4444', 170, 8);
    spawnPopup(def.head.x, def.head.y - 34, 'HÓA QUỶ 100%!', '#fca5a5', 20);
    return;
  }

  if (!vitalDead || def.dead) return;
  if (def.skills.has('unyielding') && !def.unyieldingUsed) {
    def.unyieldingUsed = true; def.unyieldingActive = true; def.unyieldingTimer = 10.0;
    spawnPopup(def.head.x, def.head.y - 32, 'BẤT KHUẤT (10s)!', '#ef4444', 18); playSFX('demon'); return;
  }
  def.releaseAllLinks();
  if (def.skills.has('mainAnime') && !def.animeUsed) {
    def.animeUsed = true; def.animeActive = true; def.animeElapsed = 0;
    def.healAllPartsFull(); def.invulnTimer = 3.6; def.stun = 0; def.freezeTimer = 0;
    queueCam({ type: 'anime', fighter: def, timer: 1.7, maxTimer: 1.7 });
    flashAlpha = 0.55; shake = 18; playSFX('anime');
    spawnRing(def.hip.x, def.hip.y, '#fbbf24', 180, 9);
    spawnPopup(def.head.x, def.head.y - 36, 'SHOUNEN MAIN ×1.5!', '#fef08a', 20);
    return;
  }

  def.dead = true; def.stun = 99;
  def.hp = 0;
  if (def.pixelTimer <= 0 && def.parts.head.hp > 0 && def.parts.torso.hp > 0) {
    def.parts.torso.hp = 0;
    def.parts.torso.broken = true;
  }
  const killer = fighters.find(f => f.id === def.lastAttackerId && f !== def);
  if (def.ridingDragon) def.ridingDragon = null;
  playSFX('ko'); shake = Math.max(shake, 18); flashAlpha = 0.35;
  spawnRing(def.hip.x, def.hip.y, def.color, 130, 8);
  spawnParts(def.hip.x, def.hip.y, def.color, 34, 13, 38, 4.5);

  if (def.skills.has('godForm') && !def.godUsed) { def.godWaiting = true; def.godWaitTimer = 3.0; spawnPopup(def.head.x, def.head.y - 28, '...THẦN NHẬP XÁC...', '#fef08a', 16); return; }
  if (def.skills.has('trueGod') && !def.trueGodUsed) { def.trueGodWaiting = true; def.trueGodWaitTimer = 3.0; spawnPopup(def.head.x, def.head.y - 28, '...CHÂN THẦN GIÁNG LÂM...', '#fef08a', 17); return; }
  if (def.skills.has('evilGod') && !def.evilUsed) { def.evilWaiting = true; def.evilWaitTimer = 3.0; spawnPopup(def.head.x, def.head.y - 28, '...ÁC THẦN...', '#c084fc', 16); return; }
  if (def.skills.has('bloodGod') && !def.bloodGodUsed) { def.bloodGodWaiting = true; def.bloodGodWaitTimer = 3.0; spawnPopup(def.head.x, def.head.y - 28, '...HUYẾT THẦN...', '#ef4444', 16); return; }
  if (def.skills.has('portalGod') && !def.portalGodUsed) { def.portalGodWaiting = true; def.portalGodWaitTimer = 3.0; spawnPopup(def.head.x, def.head.y - 28, '...HƯ KHÔNG THẦN...', '#7dd3fc', 16); return; }
  if (Registry.runOnDeath(def)) return;
  if (killer && killer.matchStats) killer.matchStats.kills++;
  if (killer) Registry.runOnKill(killer, def, true);
  checkWinner();
}

function resolveCombatPair(a, b) {
  if (a.dead || b.dead) return;
  if (a.state === 'SHOELACE' && !a.shoelaceTriggered && dist(a.hip.x, a.hip.y, b.hip.x, b.hip.y) < 62 * a.scale && Math.abs(b.hip.x - b.hip.ox) > 1.8) {
    a.shoelaceTriggered = true; const d = Math.sign(b.hip.x - b.hip.ox) || a.facing;
    if (!isGodLike(b)) { b.stun = 0.62; addV(b.head, d * 12, 8); addV(b.chest, d * 10, 4); addV(b.lFoot, -d * 8, -4); addV(b.rFoot, -d * 8, -4); }
    spawnPopup(b.head.x, b.head.y - 26, 'VẤP DÂY GIÀY!', '#fef08a', 15); playSFX('hit', 0.9);
  }
  if (b.state === 'SHOELACE' && !b.shoelaceTriggered && dist(b.hip.x, b.hip.y, a.hip.x, a.hip.y) < 62 * b.scale && Math.abs(a.hip.x - a.hip.ox) > 1.8) {
    b.shoelaceTriggered = true; const d = Math.sign(a.hip.x - a.hip.ox) || b.facing;
    if (!isGodLike(a)) { a.stun = 0.62; addV(a.head, d * 12, 8); addV(a.chest, d * 10, 4); addV(a.lFoot, -d * 8, -4); addV(a.rFoot, -d * 8, -4); }
    spawnPopup(a.head.x, a.head.y - 26, 'VẤP DÂY GIÀY!', '#fef08a', 15); playSFX('hit', 0.9);
  }
  if (a.isAttackActive() && b.isAttackActive() && !a.attackHit && !b.attackHit) {
    const la = a.getAttackInfo(), lb = b.getAttackInfo();
    if (dist(la.tip.x, la.tip.y, lb.tip.x, lb.tip.y) < 40) {
      a.attackHit = true; b.attackHit = true;
      const mx = (la.tip.x + lb.tip.x) * 0.5, my = (la.tip.y + lb.tip.y) * 0.5, d = a.hip.x < b.hip.x ? -1 : 1;
      for (const n of a.nodes) addV(n, d * 8.5, -2.5); for (const n of b.nodes) addV(n, -d * 8.5, -2.5);
      spawnRing(mx, my, '#fef08a', 82, 6); spawnParts(mx, my, '#fef08a', 18, 10, 24, 4);
      hitstop = 0.085; shake = 12; flashAlpha = 0.22; playSFX('clash'); return;
    }
  }
  checkMelee(a, b); checkMelee(b, a);
}

function checkMeleeDragons(atk) {
  if (!atk.isAttackActive() || atk.attackHit || atk.dead) return;
  const info = atk.getAttackInfo();
  for (const dr of dragons) {
    if (!dr.dead && !Registry.isFriendly(atk, dr.owner) && (distToSeg(dr.x, dr.y, info.mid.x, info.mid.y, info.tip.x, info.tip.y) < 92 || distToSeg(dr.headX, dr.headY, info.mid.x, info.mid.y, info.tip.x, info.tip.y) < 58)) {
      atk.attackHit = true; dr.takeDamage(info.dmg, atk, info.tip.x, info.tip.y, true); return;
    }
  }
  for (const pt of Registry.getActivePets()) {
    if (!pt.dead && !Registry.isFriendly(atk, pt.owner) && (distToSeg(pt.x, pt.y, info.mid.x, info.mid.y, info.tip.x, info.tip.y) < (pt.hitR || 76) || distToSeg(pt.headX, pt.headY, info.mid.x, info.mid.y, info.tip.x, info.tip.y) < 52)) {
      atk.attackHit = true;
      if (typeof pt.takeDamage === 'function') pt.takeDamage(info.dmg, atk, info.tip.x, info.tip.y, true);
      return;
    }
  }
  for (const coc of cocoons) {
    if (coc.owner !== atk && distToSeg(coc.x, coc.y, info.mid.x, info.mid.y, info.tip.x, info.tip.y) < 38) {
      atk.attackHit = true; coc.hitCount += info.heavy ? 3 : 1;
      spawnParts(coc.x, coc.y, '#f8fafc', 5, 5, 14, 2.8); playSFX('hit', 0.8); return;
    }
  }
}

function checkMelee(atk, def) {
  if (!atk.isAttackActive() || atk.attackHit || def.dead || Registry.isFriendly(atk, def)) return;
  const info = atk.getAttackInfo();
  for (const dw of droppedWeapons) {
    if (!dw.grounded && dist(info.tip.x, info.tip.y, dw.x, dw.y) < 36) {
      dw.vx = atk.facing * 18; dw.vy = -8; dw.vrot = 0.45;
      spawnSparks(dw.x, dw.y, atk.facing, -1, '#fde047', 6, 7);
      spawnPopup(dw.x, dw.y - 14, 'ĐÁ VĂNG!', '#fde047', 11);
    }
  }
  const tgts = info.kind === 'trip'
    ? [['lLeg', def.lKnee, 24], ['rLeg', def.rKnee, 24], ['lLeg', def.lFoot, 22], ['rLeg', def.rFoot, 22]]
    : [['head', def.head, 22 * def.scale], ['torso', def.chest, (def.obeseActive ? 34 : 24) * def.scale], ['lArm', def.lHand, 18 * def.scale], ['rArm', def.rHand, 18 * def.scale], ['torso', def.hip, 22 * def.scale]];

  let hit = null;
  for (const t of tgts) if (distToSeg(t[1].x, t[1].y, info.mid.x, info.mid.y, info.tip.x, info.tip.y) < t[2]) { hit = t; break; }
  if (!hit) return;
  atk.attackHit = true;
  const nx = def.hip.x >= atk.hip.x ? 1 : -1;

  if (info.kind === 'divinePierce') {
    const limbs = ['lArm', 'rArm', 'lLeg', 'rLeg'].filter(k => def.parts[k].hp > 0);
    const vitals = ['torso', 'head'].filter(k => def.parts[k].hp > 0);
    const pool = [...limbs, ...vitals];
    const pk = pool.length ? pool[Math.floor(Math.random() * pool.length)] : 'torso';
    const prevHp = Math.max(10, def.parts[pk].hp);
    def.parts[pk].hp = 0; def.parts[pk].broken = true;
    if (atk.matchStats) { atk.matchStats.dmgDealt += prevHp; atk.matchStats.limbsBroken++; }
    if (def.matchStats) def.matchStats.dmgTaken += prevHp;
    if (def.pixelTimer > 0) { def.pixelHp = Math.max(0, def.pixelHp - prevHp); def.hp = Math.max(0, Math.round(def.pixelHp)); }
    else def.hp = Math.max(0, Math.round(def.totalHp()));
    def.lastAttackerId = atk.id;
    def.hurtFlash = 1; playSFX('divineHit'); shake = Math.max(shake, 16);
    spawnRing(info.tip.x, info.tip.y, '#fef08a', 110, 8);
    spawnPopup(def.head.x, def.head.y - 30, `XUYÊN PHÁ ${PART_LABELS[pk].toUpperCase()}!`, '#fef08a', 17);
    if (prevHp > 0) {
      Registry.runOnHit(atk, def, prevHp, {
        ix: info.tip.x, iy: info.tip.y, heavy: true, sfx: 'divineHit',
        isMeleeBody: true, isDot: false, partKey: pk, crit: true, pierceAll: true, isBloodSkill: false
      });
    }
    checkDeathOrAnime(def, true); return;
  }

  if (!info.ignoreArmor && !info.bloodSkill && def.state === 'BLOCK' && def.facing === -nx && def.stun <= 0 && info.kind !== 'trip' && !atk.assassinStealth && !def.bloodGodActive) {
    if (def.guardActiveTime < 0.22) {
      Registry.runOnBlock(def, atk, 'parry');
      def.blockFlash = 1; if (!isGodLike(atk)) atk.stun = 0.44;
      for (const n of atk.nodes) addV(n, -nx * 10, -3.5);
      spawnRing(info.tip.x, info.tip.y, '#fde047', 66, 5); hitstop = 0.08; shake = 10; playSFX('parry'); return;
    }
    Registry.runOnBlock(def, atk, 'block');
    def.posture -= info.heavy ? 36 : 20; def.blockFlash = 1;
    if (def.posture <= 0) { def.posture = 100; def.state = 'RUN'; if (!isGodLike(def)) def.stun = 0.72; spawnRing(def.chest.x, def.chest.y, '#fb7185', 74, 5); hitstop = 0.06; shake = 9; playSFX('clash'); }
    else { spawnSparks(info.tip.x, info.tip.y, nx, -0.3, '#fde047', 10, 8); hitstop = 0.04; shake = Math.max(shake, 5); playSFX('block'); }
    return;
  }

  let popup = null, sfx = 'hit', kbx = nx * info.kb, kby = -0.38 * info.kb;

  if (info.unarmed && hit[0] === 'head' && !isGodLike(def) && Math.random() < 0.26) {
    def.stun = Math.max(def.stun, 0.58);
    addV(def.head, nx * 12, 6); addV(def.lFoot, -nx * 7, -4); addV(def.rFoot, -nx * 7, -4);
    popup = 'CHOÁNG NGÃ!';
  }

  if (info.kind === 'wolfClaw') { popup = 'CÀO!'; sfx = 'slashCrit'; if (!isGodLike(def)) { def.bleedTimer = Math.max(def.bleedTimer, 4.0); def.bleedOwner = atk; } }
  else if (info.kind === 'bloodSpear') { popup = 'THƯƠNG MÁU!'; sfx = 'blood'; }
  else if (info.kind === 'divineSpear') { popup = 'THÁNH THƯƠNG!'; sfx = 'divineHit'; }
  else if (info.kind === 'hammer') { popup = 'BÙM!'; sfx = 'explode'; damageTilesAt(info.tip.x, info.tip.y, 70, 550); }
  else if (info.kind === 'chainsaw') { sfx = 'chainsaw'; kbx = nx * 2; kby = -0.6; }
  else if (info.kind === 'stunBaton') { sfx = 'stun'; if (!isGodLike(def) && def.stunBatonImmune <= 0) { def.stun = 1.0; def.shockTimer = 1.0; def.stunBatonImmune = 2.6; popup = 'LIỆT ĐIỆN!'; } }
  else if (info.kind === 'dkClaw') { popup = 'CÀO!'; sfx = 'slap'; }
  else if (info.kind === 'chargedPunch') { popup = 'XUYÊN GIÁP!'; sfx = 'explode'; }
  else if (info.kind === 'slap') { popup = 'CHÁT!'; sfx = 'slap'; addV(def.head, nx * 16, -6); }
  else if (info.kind === 'slipper') { popup = 'BẸP!'; sfx = 'slipper'; addV(def.head, nx * 18, -7); }
  else if (info.kind === 'pan') { popup = 'BOONG!'; sfx = 'pan'; addV(def.head, nx * 18, -8); }
  else if (info.kind === 'headbutt') { popup = 'CỤNG ĐẦU!'; if (!isGodLike(def)) def.stun = 0.72; addV(atk.chest, -nx * 7, -2); }
  else if (info.kind === 'launchUpper') { popup = 'MÓC NGƯỢC!'; kbx = nx * 5; kby = -12; }
  else if (info.kind === 'scythe') { kbx = -nx * 9; popup = 'MÓC!'; }
  else if (info.kind === 'spear') { popup = 'CHỌC NHẤC!'; kbx = nx * 4; kby = -19; }
  else if (info.kind === 'trip') { popup = 'VẤP!'; addV(def.lFoot, -nx * 10, -4); addV(def.rFoot, -nx * 10, -4); addV(def.head, nx * 9, 8); if (!isGodLike(def)) def.stun = 0.55; }
  else if (info.kind === 'sumoPush') { popup = 'ĐẨY SUMÔ!'; kbx = nx * 24; kby = -5; }
  else if (info.kind === 'shoulderRam') { popup = 'BÁT CỰC!'; kbx = nx * 26; kby = -7; }

  dealDamage(atk, def, info.dmg, info.tip.x, info.tip.y, kbx, kby, info.heavy, sfx, popup, hit[0], true, true, !!info.ignoreArmor, false, false, false, !!info.bloodSkill);
}

function separateBodies() {
  const linked = (a, b) => a.biteTarget === b || a.wolfMaulTarget === b || a.grabTarget === b || a.mountTarget === b || a.suplexTarget === b || a.swingTarget === b || a.collarTarget === b || a.lockTarget === b;
  for (let i = 0; i < fighters.length; i++) {
    for (let j = i + 1; j < fighters.length; j++) {
      const a = fighters[i], b = fighters[j];
      if (a.dead || b.dead || a.ridingDragon || b.ridingDragon || linked(a, b) || linked(b, a)) continue;
      if (Math.abs(a.hip.y - b.hip.y) > 72 * Math.max(a.scale, b.scale)) continue;
      let dx = b.hip.x - a.hip.x; const md = 16 * (a.scale + b.scale);
      if (Math.abs(dx) < md) {
        if (Math.abs(dx) < 0.5) dx = (a.id < b.id ? 1 : -1) * 0.5;
        const push = (md - Math.abs(dx)) * 0.28;
        const leftCrowded = Math.min(a.hip.x, b.hip.x) - WALL_L < md * 1.25;
        const rightCrowded = WALL_R - Math.max(a.hip.x, b.hip.x) < md * 1.25;
        if (leftCrowded) {
          const outer = a.hip.x < b.hip.x ? a : b, inner = outer === a ? b : a;
          outer.hip.x += push * 1.5; inner.hip.x += push * 0.5;
        } else if (rightCrowded) {
          const outer = a.hip.x > b.hip.x ? a : b, inner = outer === a ? b : a;
          outer.hip.x -= push * 1.5; inner.hip.x -= push * 0.5;
        } else {
          const dir = Math.sign(dx); a.hip.x -= dir * push; b.hip.x += dir * push;
        }
      }
    }
  }
}

function explodeAt(x, y, owner, r, dmg, kb, color = '#fb923c', isFire = false) {
  const hit = new Set();
  if (isFire) igniteWebsAndCocoonsAt(x, y, r, owner);
  damageTilesAt(x, y, r * 0.95, Math.max(850, dmg * 25));
  for (const coc of cocoons) if (!Registry.isFriendly(owner, coc.owner) && dist(x, y, coc.x, coc.y) < r + 24) coc.hitCount += 6;
  addDecal(x, FLOOR - 2, 'scorch', r * 0.42);
  spawnRing(x, y, color, r, 8); spawnParts(x, y, color, 28, 13, 30, 5);
  playSFX('explode'); shake = Math.max(shake, 16); flashAlpha = 0.28;
  for (const f of fighters) {
    if (!f.dead) {
      const dx = f.hip.x - x, dy = f.hip.y - y, d = Math.hypot(dx, dy) || 1;
      if (d < r) {
        const m = 1 - (d / r) * 0.65;
        if (dealDamage(owner, f, dmg * m, f.chest.x, f.chest.y, (dx / d) * kb * m, (dy / d) * kb * m - 6, true, 'hit', null, null, false)) {
          hit.add(f);
          if (isFire && !isGodLike(f) && !f.dead) { f.burnTimer = Math.max(f.burnTimer, 2.2); f.burnOwner = owner; }
        }
      }
    }
  }
  for (const dr of dragons) if (!dr.dead && !Registry.isFriendly(owner, dr.owner) && dist(x, y, dr.x, dr.y) < r + 42) dr.takeDamage(dmg, owner, x, y, true);
  for (const pt of Registry.getActivePets()) {
    if (!pt.dead && !Registry.isFriendly(owner, pt.owner) && dist(x, y, pt.x, pt.y) < r + 48 && typeof pt.takeDamage === 'function') {
      pt.takeDamage(dmg, owner, x, y, true);
    }
  }
  for (const dw of droppedWeapons) { const dx = dw.x - x, dy = dw.y - y, d = Math.hypot(dx, dy) || 1; if (d < r) { dw.vx += (dx / d) * 12; dw.vy += (dy / d) * 10 - 5; dw.vrot += rand(-0.3, 0.3); } }
  return hit;
}

Fighter.prototype.spendBloodCost = function(cost) {
  const availHp = Math.max(0, this.hp - 1);
  if (availHp + this.blackBlood < cost) return false;
  const fromHp = Math.min(availHp, cost), fromBB = cost - fromHp;
  if (fromHp > 0) {
    const maxTot = Math.max(1, this.totalMaxHp());
    for (const p of Object.values(this.parts)) p.hp = Math.max(0.2, p.hp - fromHp * (p.max / maxTot));
    this.hp = Math.max(1, Math.round(this.totalHp()));
  }
  if (fromBB > 0) this.blackBlood = Math.max(0, this.blackBlood - fromBB);
  return true;
};

Fighter.prototype.castBloodSkill = function(opp, kind) {
  const f = this.facing;
  if (kind === 'bloodFist') {
    if (!this.spendBloodCost(50)) return false;
    bloodFists.push({ x: this.chest.x + f * 48, y: this.chest.y - 10, vx: f * 22, owner: this, life: 1.25, r: 72, hitSet: new Set() });
    playSFX('blood'); shake = Math.max(shake, 11);
    spawnPopup(this.head.x, this.head.y - 32, 'ĐẠI QUYỀN MÁU!', '#ef4444', 18);
    return true;
  }
  if (kind === 'bloodFoot') {
    if (!this.spendBloodCost(50)) return false;
    bloodFeet.push({ x: clamp(opp.hip.x, WALL_L + 75, WALL_R - 75), y: CEIL - 120, vy: 28, owner: this, life: 1.2, stomped: false });
    playSFX('blood');
    spawnPopup(this.head.x, this.head.y - 32, 'CỰ CƯỚC MÁU!', '#ef4444', 18);
    return true;
  }
  if (kind === 'bloodSpear') {
    if (!this.bloodSpearActive) {
      if (!this.spendBloodCost(500)) return false;
      this.bloodSpearActive = true;
      spawnRing(this.rHand.x, this.rHand.y, '#991b1b', 130, 8);
      spawnPopup(this.head.x, this.head.y - 36, 'THƯƠNG MÁU (-500)!', '#fca5a5', 19);
      playSFX('demon'); return true;
    }
    if (!this.spendBloodCost(50)) return false;
    this.startAttack('bloodSpear'); playSFX('blood'); return true;
  }
  // v13: Huyết Châm 15s CD → Đại Huyết Châm (Kiểu 1) / Huyết Vũ Châm (Kiểu 2)
  if (kind === 'bloodNeedle') {
    if (this.bloodNeedleCd > 0 || this.bloodNeedleChargeTimer > 0) return false;
    this.bloodNeedleCd = 15.0;
    this.bloodNeedleChargeTimer = 0.85;
    this.bloodNeedleTarget = opp;
    this.bloodNeedleMode = (this.blackBlood >= 500 && Math.random() < 0.5) ? 2 : 1;
    playSFX('blood');
    spawnPopup(this.head.x, this.head.y - 34, this.bloodNeedleMode === 1 ? 'TỤ ĐẠI HUYẾT CHÂM...' : 'TỤ HUYẾT VŨ CHÂM...', '#ef4444', 17);
    return true;
  }
  return false;
};

Fighter.prototype.fireSpiderThread = function(tx, ty) {
  const a = Math.atan2(ty - this.rHand.y, tx - this.rHand.x);
  spiderThreads.push({ x: this.rHand.x, y: this.rHand.y, vx: Math.cos(a) * 24, vy: Math.sin(a) * 24, owner: this, life: 0.9, state: 'fly', grabbedFighter: null, grabbedWeapon: null });
  playSFX('web'); spawnPopup(this.head.x, this.head.y - 22, 'PHÓNG TƠ!', '#e2e8f0', 12);
};

Fighter.prototype.advanceWallBreaker = function(dt) {
  this.wallBreakTimer -= dt;
  const t = this.wallBreakTarget;
  if (!t || t.dead) { this.wallBreakStep = 0; this.state = 'RUN'; return; }

  const s = this.scale;
  const w1x = this.wallBreakSide === -1 ? WALL_L + 18 * s : WALL_R - 18 * s;
  const w2x = this.wallBreakSide === -1 ? WALL_R - 18 * s : WALL_L + 18 * s;

  if (this.wallBreakStep === 1) {
    pullW(this.hip, w1x, H * 0.44, 0.34, 0.22);
    this.pushAfterimage(0.25);
    if (Math.abs(this.hip.x - w1x) < 28 || this.wallBreakTimer <= 0) {
      this.wallBreakStep = 2; this.wallBreakTimer = 0.14;
      spawnSparks(w1x, this.hip.y, -this.wallBreakSide, 0, '#fde047', 14, 10);
      spawnRing(w1x, this.hip.y, '#fde047', 54, 4);
    }
  } else if (this.wallBreakStep === 2) {
    pullW(this.hip, w1x, H * 0.44, 0.4, 0.28);
    if (this.wallBreakTimer <= 0) { this.wallBreakStep = 3; this.wallBreakTimer = 0.95; }
  } else if (this.wallBreakStep === 3) {
    pullW(this.hip, w2x, H * 0.28, 0.36, 0.20);
    this.pushAfterimage(0.28);
    if (Math.abs(this.hip.x - w2x) < 28 || this.wallBreakTimer <= 0) {
      this.wallBreakStep = 4; this.wallBreakTimer = 0.16;
      spawnSparks(w2x, this.hip.y, this.wallBreakSide, 0, '#fde047', 16, 11);
      spawnRing(w2x, this.hip.y, '#fde047', 64, 5);
      spawnPopup(this.head.x, this.head.y - 26, 'VỠ SÀN!', '#fde047', 18);
      queueCam({ type: 'wallBreaker', fighter: this, timer: 1.05, maxTimer: 1.05 });
    }
  } else if (this.wallBreakStep === 4) {
    pullW(this.hip, w2x, H * 0.28, 0.4, 0.28);
    if (this.wallBreakTimer <= 0) { this.wallBreakStep = 5; this.wallBreakTimer = 0.45; }
  } else if (this.wallBreakStep === 5) {
    const topY = Math.max(CEIL + 58, t.head.y - 165);
    pullW(this.hip, t.head.x, topY, 0.34, 0.20);
    this.facing = t.hip.x >= this.hip.x ? 1 : -1;
    this.pushAfterimage(0.32);
    if ((Math.abs(this.hip.x - t.head.x) < 36 && Math.abs(this.hip.y - topY) < 42) || this.wallBreakTimer <= 0) {
      this.wallBreakStep = 6; this.wallBreakTimer = 0.55;
    }
  } else if (this.wallBreakStep === 6) {
    pullW(this.hip, t.head.x, t.head.y - 10 * s, 0.46, 0.14);
    this.pushAfterimage(0.38);
    const hitHead = dist(this.hip.x, this.hip.y, t.head.x, t.head.y) < 58 * s;
    if (hitHead || this.wallBreakTimer <= 0) {
      this.wallBreakStep = 0; this.state = 'RUN';
      const impactY = Math.min(FLOOR, getSurf(t.hip.x, t.hip.y));
      floorCracks.push({ x: t.hip.x, y: impactY, life: 16 });
      addDecal(t.hip.x, impactY - 2, 'crack', 46);
      damageTilesAt(t.hip.x, impactY, 120, 1100);
      if (!isGodLike(t)) t.stun = Math.max(t.stun, 1.0);
      pullW(t.head, t.hip.x, impactY - 6, 0.48, 0.2);

      const hasWep = this.weaponId !== 'none';
      const fc = hasWep ? true : (Math.random() < 0.5);
      dealDamage(this, t, this.stat('damage') * (hasWep ? 2.85 : 2.3), t.head.x, t.head.y, 0, 18, true, 'explode',
        hasWep ? 'CẮM VŨ KHÍ CRIT!' : (fc ? 'CẮM ĐẦU CRIT!' : 'CẮM ĐẦU!'), 'head', true, true, false, fc);
      spawnRing(t.hip.x, impactY, '#fbbf24', 220, 12);
      spawnParts(t.hip.x, impactY - 4, '#fbbf24', 26, 12, 26, 4.5);
      shake = Math.max(shake, 28);
    }
  }
};

Fighter.prototype.triggerNuke = function() {
  this.nukeUsed = true; this.weaponId = 'none';
  if (isVoidMap) {
    spawnPopup(this.head.x, this.head.y - 30, 'HƯ VÔ NUỐT HẠT NHÂN!', '#a855f7', 17);
    playSFX('portal'); return;
  }
  queueCam({ type: 'nuke', fighter: this, timer: 1.9, maxTimer: 1.9 });
  nukeBomb = { x: W / 2, y: -120, vy: 2.5, owner: this, delay: 1.5, portalRedirected: false };
  spawnPopup(this.head.x, this.head.y - 28, 'HẠT NHÂN 👍', '#fef08a', 17);
  playSFX('anime');
};

Fighter.prototype.pickStyleAttack = function() {
  let p = ['jab', 'kick', 'spinKick', 'uppercut'];
  if (this.style === 'boxing') p = ['jab', 'uppercut', 'slip'];
  else if (this.style === 'karate') p = ['jab', 'kick', 'jab', 'kick'];
  else if (this.style === 'taekwondo') p = ['kick', 'spinKick', 'spinKick', 'dropKick'];
  else if (this.style === 'jujutsu') p = ['trip', 'kick', 'armlock', 'leglock'];
  else if (this.style === 'muaythai') p = ['uppercut', 'kick', 'uppercut', 'spinKick'];
  else if (this.style === 'wingchun') p = ['jab', 'jab', 'jab', 'slap'];
  else if (this.style === 'drunken') p = ['slap', 'trip', 'slip', 'kick', 'jab'];
  else if (this.style === 'capoeira') p = ['spinKick', 'dropKick', 'trip', 'spinKick', 'kick'];
  else if (this.style === 'sumo') p = ['sumoPush', 'headbutt', 'slap', 'sumoPush'];
  else if (this.style === 'wrestling') p = ['trip', 'armlock', 'leglock', 'jab', 'sumoPush'];
  else if (this.style === 'baji') p = ['shoulderRam', 'uppercut', 'launchUpper', 'jab'];
  else if (this.style === 'ninjutsu') p = ['jab', 'spinKick', 'slip', 'dropKick', 'jab'];
  if (this.isSkillReady('slap')) p.push('slap');
  if (this.isSkillReady('sweepDropKick')) p.push(Math.random() < 0.5 ? 'trip' : 'dropKick');
  if (this.isSkillReady('headbutt')) p.push('headbutt');
  if (this.isSkillReady('launchUpper')) p.push('launchUpper');
  return p[Math.floor(Math.random() * p.length)];
};

Fighter.prototype.aimJ = function(r) {
  return rand(-(1 - this.stat('accuracy') / 100) * r * 2.2, (1 - this.stat('accuracy') / 100) * r * 2.2);
};

Fighter.prototype.tryCastSkill = function(opp, all, d, absDx, dy) {
  if (isInsideDomain() || this.werewolfActive || this.bloodGodActive) return false;
  const isProxy = !!opp.isDragonProxy;
  const notTrapped = !isProxy && !opp.inCocoon && opp.webSnaredTimer <= 0 && !opp.beingTkBy && !opp.ridingDragon && !opp.trappedBy && !opp.inIronMaiden && opp.netTimer <= 0 && opp.vineTimer <= 0 && opp.pinnedWallTimer <= 0;
  const canGrabOpp = notTrapped && !isGodLike(opp);
  const c = [];

  if (this.isSkillReady('darkSphere') && d > 75 && d < 540) c.push('darkSphere');
  if (this.isSkillReady('meteor')) c.push('meteor');
  if (!isProxy && this.isSkillReady('stealArmor') && d < 105 * this.scale && !this.skills.has('plantMan') && PART_KEYS.some(k => opp.armor[k].id !== 'none' && opp.armor[k].dur > 0)) c.push('stealArmor');
  if (this.isSkillReady('hook') && d > 110 && d < 560) c.push('hook');
  if (!isProxy && this.isSkillReady('net') && !this.netUsed && d > 70 && d < 460) c.push('net');
  if (this.isSkillReady('chargedPunch') && d > 90 && d < 520) c.push('chargedPunch');
  if (this.isSkillReady('musicBox')) c.push('musicBox');
  if (!isProxy && !isGodLike(opp) && this.isSkillReady('pixelArt') && d < 480 && opp.pixelTimer <= 0) c.push('pixelArt');
  if (this.isSkillReady('sleep') && this.isBelowRatio(0.50)) c.push('sleep');
  if (this.isSkillReady('cry') && this.isBelowRatio(0.70)) c.push('cry');
  if (this.isSkillReady('shield') && (d < 160 || projectiles.length > 0)) c.push('shield');
  if (this.isSkillReady('weaponUpgrade') && !this.weaponUpgraded && this.weaponId !== 'none') c.push('weaponUpgrade');
  if (!isProxy && this.isSkillReady('stealWeapon') && d < 95 * this.scale && opp.weaponId !== 'none') c.push('stealWeapon');
  if (this.isSkillReady('giant') && this.giantTimer <= 0) c.push('giant');
  if (this.isSkillReady('giantLimb')) c.push('giantLimb');
  if (!isProxy && !isGodLike(opp) && this.isSkillReady('shrink') && d < 420 && opp.shrinkTimer <= 0) c.push('shrink');
  if (this.isSkillReady('auraFarm') && d > 95 && !this.ridingDragon) c.push('auraFarm');
  if (!isProxy && !isWindmillMap && this.isSkillReady('wallBreaker') && d < 620 && !this.ridingDragon) c.push('wallBreaker');
  if (this.isSkillReady('gunBarrage') && d > 80 && d < 560) c.push('gunBarrage');
  if (this.isSkillReady('groundSpikes') && d > 60 && d < 460 && !isGravityRoom) c.push('groundSpikes');
  if (this.isSkillReady('ice') && d > 60 && d < 460 && !isGravityRoom) c.push('ice');
  if (this.isSkillReady('clone') && this.shadowTimer <= 0) c.push('clone');
  if (this.isSkillReady('timestop') && timeStopTimer <= 0) c.push('timestop');
  if (this.isSkillReady('iceAge')) c.push('iceAge');
  if (canGrabOpp && this.isSkillReady('telekinesis') && d < 360) c.push('telekinesis');
  if (this.isSkillReady('blackhole') && d > 60) c.push('blackhole');
  if (this.isSkillReady('tornado') && d < 280) c.push('tornado');
  if (this.isSkillReady('lightning') && d > 70 && d < 520) c.push('lightning');
  if (this.isSkillReady('fireball') && d > 80 && d < 500) c.push('fireball');
  if (this.isSkillReady('beam') && d > 110 && d < 540 && Math.abs(dy) < 110) c.push('beam');
  if (this.isSkillReady('blink') && d > 130 && d < 460 && !this.ridingDragon) c.push('blink');
  if (this.isSkillReady('dashSlash') && d > 95 && d < 320 && Math.abs(dy) < 95 && !this.ridingDragon) c.push('dashSlash');
  if (notTrapped && this.isSkillReady('swap') && (d > 140 || projectiles.length > 0) && !this.ridingDragon) c.push('swap');
  if (canGrabOpp && this.isSkillReady('suplex') && d < 92 * this.scale) c.push('suplex');
  if (canGrabOpp && this.isSkillReady('grab') && d < 92 * this.scale) c.push('grab');
  if (canGrabOpp && this.isSkillReady('swingThrow') && d < 92 * this.scale) c.push('swingThrow');
  if (canGrabOpp && this.isSkillReady('collarCrit') && d < 90 * this.scale) c.push('collarCrit');
  if (this.isSkillReady('obese') && this.obeseActive && d < 180 && !this.ridingDragon) c.push('obese');
  if (canGrabOpp && this.isSkillReady('bite') && d < 86 * this.scale) c.push('bite');
  if (!isProxy && this.isSkillReady('taunt') && d < 300) c.push('taunt');
  if (this.isSkillReady('spit') && d > 65 && d < 280) c.push('spit');
  if (this.isSkillReady('banana') && !isGravityRoom) c.push('banana');
  if (!c.length) return false;

  const sk = c[Math.floor(Math.random() * c.length)];
  this.useSkillCost(sk);
  return this.executeSkill(sk, opp, all);
};

Fighter.prototype.executeSkill = function(sk, opp, all) {
  const isProxy = !!(opp && opp.isDragonProxy);
  const notTrapped = !isProxy && opp && !opp.inCocoon && opp.webSnaredTimer <= 0 && !opp.beingTkBy && !opp.ridingDragon && !opp.trappedBy && !opp.inIronMaiden && opp.netTimer <= 0 && opp.vineTimer <= 0 && opp.pinnedWallTimer <= 0;

  if (sk === 'darkSphere') throwDarkSphere(this, opp.hip.x, opp.hip.y);
  else if (sk === 'meteor') {
    const n = Math.random() < 0.5 ? 2 : 3;
    for (let k = 0; k < n; k++) {
      projectiles.push({ kind: 'meteor', x: clamp(opp.hip.x + rand(-130, 130), WALL_L + 60, WALL_R - 60) - 80, y: CEIL - rand(40, 140), vx: rand(4, 7), vy: rand(11, 14), owner: this, life: 3, color: '#f97316', r: 28, dmg: this.stat('damage') * 1.15, trail: [] });
    }
    spawnPopup(this.head.x, this.head.y - 24, 'THIÊN THẠCH!', '#fb923c', 15);
  } else if (sk === 'stealArmor') {
    const worn = PART_KEYS.filter(k => opp.armor[k].id !== 'none' && opp.armor[k].dur > 0);
    if (worn.length) {
      const pk = worn[Math.floor(Math.random() * worn.length)];
      VFX.skill('stealArmor', { owner: this, victim: opp });
      this.armor[pk] = { ...opp.armor[pk], assembled: true };
      opp.armor[pk] = { id: 'none', dur: 0, maxDur: 0, assembled: true, crits: 0, timer: 0 };
      spawnPopup(this.head.x, this.head.y - 26, `CƯỚP GIÁP ${PART_LABELS[pk].toUpperCase()}!`, '#fde047', 13); playSFX('parry');
    }
  } else if (sk === 'hook') {
    const a = Math.atan2(opp.chest.y - this.rHand.y, opp.chest.x - this.rHand.x) + this.aimJ(0.2);
    hooks.push({ x: this.rHand.x, y: this.rHand.y, vx: Math.cos(a) * 26, vy: Math.sin(a) * 26, owner: this, life: 1.2, state: 'fly', target: null, px: 0, py: 0 });
    playSFX('gun'); spawnPopup(this.head.x, this.head.y - 22, 'MÓC!', '#bae6fd', 13);
  } else if (sk === 'net') {
    this.netUsed = true;
    const a = Math.atan2(opp.chest.y - this.rHand.y - 42, opp.chest.x - this.rHand.x);
    nets.push({ x: this.rHand.x, y: this.rHand.y, vx: Math.cos(a) * 14, vy: Math.sin(a) * 14 - 4, owner: this, life: 2.8, r: 88, rot: 0, squash: 0, burning: false, burnTimer: 0 });
    spawnPopup(this.head.x, this.head.y - 26, 'QUĂNG LƯỚI!', '#fde047', 14);
  } else if (sk === 'chargedPunch') {
    this.chargeTimer = 3.0; spawnPopup(this.head.x, this.head.y - 28, 'TỤ LỰC (3s)!', '#fde047', 15);
  } else if (sk === 'musicBox') {
    musicBoxTimer = 3.0; musicBoxOwner = this; musicNotes = []; playSFX('music');
    spawnPopup(this.head.x, this.head.y - 30, '🎵 HỘP NHẠC!', '#fef08a', 16);
  } else if (sk === 'pixelArt') {
    opp.pixelTimer = 6.5; opp.pixelMax = Math.max(10, opp.totalMaxHp()); opp.pixelHp = Math.max(1, opp.totalHp());
    spawnRing(opp.hip.x, opp.hip.y, '#38bdf8', 85, 6); spawnPopup(opp.head.x, opp.head.y - 26, 'PIXEL!', '#7dd3fc', 15); playSFX('timestop');
  } else if (sk === 'sleep') {
    this.sleepTimer = 2.4; if (!isProxy && !isGodLike(opp)) opp.confuseTimer = 1.6;
    spawnPopup(this.head.x, this.head.y - 22, 'NGỦ...', '#bae6fd', 14);
  } else if (sk === 'cry') {
    this.cryTimer = 1.5; if (!isProxy && !isGodLike(opp)) opp.confuseTimer = 1.5;
    spawnPopup(this.head.x, this.head.y - 24, 'HUHU 😭', '#38bdf8', 14);
  } else if (sk === 'stealWeapon') {
    if (!Registry.canPickupWeapon(this) || opp.weaponId === 'none') return false;
    VFX.skill('stealWeapon', { owner: this, victim: opp });
    const st = opp.weaponId; opp.weaponId = 'none'; opp.weaponUpgraded = false; opp.divineShieldActive = false; this.weaponId = st;
    if (st === 'divineShield') this.divineShieldActive = true;
    spawnPopup(this.head.x, this.head.y - 24, `CƯỚP ${WMAP[st].name.toUpperCase()}!`, '#fde047', 13); playSFX('parry');
  } else if (sk === 'shrink') {
    opp.shrinkTimer = 6.5; spawnRing(opp.hip.x, opp.hip.y, '#c084fc', 55, 4);
    spawnPopup(opp.head.x, opp.head.y - 22, 'TÍ HON!', '#e9d5ff', 14); playSFX('timestop');
  } else if (sk === 'wallBreaker') {
    VFX.skill('wallBreaker', { fighter: this, x: this.hip.x, y: this.hip.y, side: this.hip.x < W / 2 ? -1 : 1 });
    this.wallBreakStep = 1;
    this.wallBreakTarget = opp;
    this.wallBreakTimer = 0.85;
    this.wallBreakSide = this.hip.x < W / 2 ? -1 : 1;
    spawnPopup(this.head.x, this.head.y - 24, 'LIÊN HOÀN VỠ SÀN!', '#fde047', 15);
  } else if (sk === 'gunBarrage') {
    gunBarrages.push({ owner: this, target: opp, timer: 1.35, tick: 0 });
    spawnPopup(this.head.x, this.head.y - 26, 'XẢ 10 SÚNG!', '#fbbf24', 15);
  } else if (sk === 'groundSpikes' || sk === 'ice') {
    const isIce = sk === 'ice';
    const dir = opp.hip.x >= this.hip.x ? 1 : -1;
    for (let k = 1; k <= 6; k++) spikes.push({ x: clamp(this.hip.x + dir * k * 54, WALL_L + 16, WALL_R - 16), y: FLOOR, h: 0, targetH: 76, delay: k * 0.06, life: 0.95, owner: this, hitSet: new Set(), ice: isIce });
    spawnPopup(this.head.x, this.head.y - 24, isIce ? 'GAI BĂNG!' : 'GAI ĐẤT!', isIce ? '#7dd3fc' : '#e2e8f0', 14);
    playSFX(isIce ? 'dragonIce' : 'hit', 1.2);
  } else if (sk === 'clone') {
    this.shadowTimer = 9; spawnRing(this.hip.x, this.hip.y, '#a855f7', 75, 5);
    spawnPopup(this.head.x, this.head.y - 26, 'BÓNG QUÁI VẬT!', '#e9d5ff', 14); playSFX('demon');
  } else if (sk === 'suplex') {
    this.suplexTarget = opp; this.suplexTimer = 0.62;
    this.suplexArm = Math.random() < 0.5 ? 'lArm' : 'rArm';
    spawnPopup(this.hip.x, this.hip.y - 28, 'QUẬT TAY!', '#fbbf24', 14);
  } else if (sk === 'shield') {
    this.shieldTimer = 2.8; spawnPopup(this.head.x, this.head.y - 20, 'KHIÊN!', '#38bdf8', 13);
  } else if (sk === 'weaponUpgrade') {
    this.weaponUpgraded = true; spawnRing(this.rHand.x, this.rHand.y, '#fef08a', 72, 6);
    spawnPopup(this.head.x, this.head.y - 26, 'CƯỜNG HÓA VŨ KHÍ!', '#fde047', 15); playSFX('anime');
  } else if (sk === 'giant') {
    this.giantTimer = 5.5; spawnRing(this.hip.x, this.hip.y, '#fbbf24', 110, 7);
    spawnPopup(this.head.x, this.head.y - 26, 'KHỔNG LỒ ×2!', '#fbbf24', 16);
  } else if (sk === 'giantLimb') {
    const isK = Math.random() < 0.5; this.giantLimbType = isK ? 'foot' : 'hand'; this.giantLimbTimer = 0.78;
    spawnPopup(this.head.x, this.head.y - 24, isK ? 'CHÂN KHỔNG LỒ ×2!' : 'TAY KHỔNG LỒ ×2!', '#fb923c', 14);
    this.startAttack(isK ? 'kick' : 'jab');
  } else if (sk === 'auraFarm') {
    this.auraFarmTimer = 2.8;
    this.auraWalkToWall = true;
    this.auraWallSide = this.hip.x < W / 2 ? -1 : 1;
    this.auraX = this.auraWallSide === -1 ? WALL_L + 16 * this.scale : WALL_R - 16 * this.scale;
    spawnPopup(this.head.x, this.head.y - 28, 'AURA FARMING', '#c084fc', 14);
  } else if (sk === 'timestop') {
    timeStopOwner = this; timeStopTimer = 2.0; playSFX('timestop'); shake = Math.max(shake, 10); flashAlpha = 0.25;
    spawnRing(this.hip.x, this.hip.y, '#a78bfa', 260, 8);
    spawnPopup(this.head.x, this.head.y - 28, 'DỪNG THỜI GIAN (2s)!', '#e9d5ff', 17);
  } else if (sk === 'iceAge') {
    VFX.skill('iceAge');
    playSFX('clash'); flashAlpha = 0.28; spawnRing(this.hip.x, this.hip.y, '#67e8f9', 360, 10);
    spawnPopup(this.head.x, this.head.y - 30, 'KỶ BĂNG HÀ!', '#cffafe', 18);
    for (const o of all) {
      if (o !== this && !o.dead && !isGodLike(o) && !Registry.isFriendly(this, o)) { if (dealDamage(this, o, 5, o.chest.x, o.chest.y, 0, 0, false, 'block', null, 'torso', false, false, false, false, true) && !o.dead) o.freezeTimer = 2.6; }
    }
    for (const h of hazards) if (h.kind === 'firePuddle') { h.kind = 'glue'; h.life = Math.min(h.life, 4); }
  } else if (sk === 'telekinesis') {
    this.tkTarget = opp; opp.beingTkBy = this; this.tkTimer = 1.55; this.tkPhase = 0;
    spawnPopup(this.head.x, this.head.y - 24, 'ĐIỀU KHIỂN!', '#c084fc', 14); playSFX('laser');
  } else if (sk === 'blackhole') {
    blackholes.push({ x: W / 2, y: (CEIL + FLOOR) * 0.54, owner: this, life: 2.2, r: 16 });
    spawnPopup(W / 2, (CEIL + FLOOR) * 0.54 - 46, 'HỐ ĐEN GIỮA SÂN!', '#c084fc', 17);
  } else if (sk === 'tornado') {
    tornadoes.push({ x: this.hip.x + this.facing * 70, y: FLOOR - 20, vx: this.facing * 4.0, owner: this, life: 2.6, fire: false, tick: 0.18 });
    spawnPopup(this.hip.x + this.facing * 60, this.hip.y - 50, 'LỐC GIÓ!', '#bae6fd', 14);
  } else if (sk === 'lightning') {
    const lx = opp.hip.x + (Math.random() < this.stat('accuracy') / 100 ? 0 : rand(-70, 70));
    lightnings.push({ x: lx, life: 0.34, owner: this }); playSFX('lightning'); shake = Math.max(shake, 10);
    addDecal(lx, FLOOR - 1, 'scorch', 18);
    if (Math.abs(opp.hip.x - lx) < 55) { if (dealDamage(this, opp, this.stat('damage') * 1.45, opp.chest.x, opp.chest.y, rand(-4, 4), -6, false, 'hit', 'GIẬT!', 'torso', false) && !opp.dead && !isProxy && !isGodLike(opp)) opp.shockTimer = 0.5; }
  } else if (sk === 'fireball') {
    const a = Math.atan2(opp.chest.y - this.chest.y, opp.chest.x - this.chest.x) + this.aimJ(0.32);
    projectiles.push({ kind: 'fireball', x: this.rHand.x, y: this.rHand.y, vx: Math.cos(a) * 12, vy: Math.sin(a) * 12, owner: this, life: 2.6, color: '#fb923c', r: 12, dmg: this.stat('damage') * 1.3 });
  } else if (sk === 'beam') {
    this.state = 'BEAM'; this.stateTimer = 0.7; this.beamCharge = 1;
    spawnPopup(this.head.x, this.head.y - 24, 'GỒNG...', '#38bdf8', 13);
  } else if (sk === 'blink') {
    const oldX = this.hip.x, oldY = this.hip.y;
    spawnParts(this.hip.x, this.hip.y, this.color, 14, 7, 20, 4);
    const dx = clamp(opp.hip.x - (opp.facing || 1) * 52, WALL_L + 30, WALL_R - 30) - this.hip.x;
    this.shiftPosition(dx, (opp.hip.y - 6) - this.hip.y);
    VFX.skill('blink', { x1: oldX, y1: oldY, x2: this.hip.x, y2: this.hip.y });
    spawnParts(this.hip.x, this.hip.y, this.accent, 14, 7, 20, 4);
    this.facing = opp.hip.x >= this.hip.x ? 1 : -1;
    spawnPopup(this.head.x, this.head.y - 18, 'BỤP!', '#e9d5ff', 13); this.startAttack('kick');
  } else if (sk === 'dashSlash') {
    const oldX = this.hip.x, oldY = this.hip.y;
    const dir = opp.hip.x >= this.hip.x ? 1 : -1; this.facing = dir;
    VFX.skill('dashSlash', { x1: oldX, y1: oldY, x2: opp.chest.x, y2: opp.chest.y });
    for (const n of this.nodes) addV(n, dir * 21, -2.5);
    this.startAttack('jab'); spawnPopup(this.hip.x, this.hip.y - 24, 'LƯỚT!', this.accent, 13);
  } else if (sk === 'swap' && notTrapped) {
    const ax = this.hip.x, ay = this.hip.y, bx = opp.hip.x, by = opp.hip.y;
    VFX.skill('swap', { ax, ay, bx, by });
    this.shiftPosition(bx - ax, by - ay); opp.shiftPosition(ax - bx, ay - by);
    spawnRing(ax, ay, '#c084fc', 55, 4); spawnRing(bx, by, '#c084fc', 55, 4);
    spawnPopup((ax + bx) * 0.5, (ay + by) * 0.5 - 30, 'ĐỔI CHỖ!', '#e9d5ff', 13);
  } else if (sk === 'grab') {
    this.grabTarget = opp; this.grabTimer = 0.58; spawnPopup(this.hip.x, this.hip.y - 30, 'TÚM!', '#fde047', 13);
  } else if (sk === 'swingThrow') {
    this.swingTarget = opp; this.swingTimer = 1.1; spawnPopup(this.hip.x, this.hip.y - 30, 'XOAY VÒNG!', '#fbbf24', 14);
  } else if (sk === 'collarCrit') {
    this.collarTarget = opp; this.collarTimer = 1.25; this.collarTick = 0.08; spawnPopup(this.hip.x, this.hip.y - 30, 'TÚM CỔ CRIT!', '#fb7185', 14);
  } else if (sk === 'obese') {
    for (const n of this.nodes) {
      addV(n, Math.sign(opp.hip.x - this.hip.x) * 8.5, -8.5);
      if (n.y - n.oy < -8.5) n.oy = n.y + 8.5;
    }
    this.startAttack('obeseCrush'); spawnPopup(this.head.x, this.head.y - 26, 'ĐÈ BẸP!', '#fb923c', 15);
  } else if (sk === 'bite') {
    this.biteTarget = opp; this.biteTimer = 0.95; this.biteTick = 0.1;
    this.healHp(this.totalMaxHp() * 0.05, false);
    spawnPopup(opp.head.x, opp.head.y - 22, 'NGOẠM +5% HP!', '#fb7185', 13);
  } else if (sk === 'taunt') {
    this.state = 'TAUNT'; this.stateTimer = 0.45;
    if (!isGodLike(opp)) opp.tiltTimer = 4.5;
    const swears = ['@#$%!'];
    for (let k = 0; k < 2; k++) {
      const txt = swears[Math.floor(Math.random() * swears.length)];
      spawnTauntPopup(this.head.x, this.head.y - 24 - k * 16, txt, k === 0 ? '#fde047' : '#fb7185', 15);
    }
  } else if (sk === 'spit') {
    const a = Math.atan2(opp.head.y - this.head.y, opp.head.x - this.head.x) + this.aimJ(0.25);
    projectiles.push({ kind: 'spit', x: this.head.x + this.facing * 12, y: this.head.y + 3, vx: Math.cos(a) * 12, vy: Math.sin(a) * 12 - 1.5, owner: this, life: 1.5, color: '#bae6fd', r: 4.5, dmg: 1 });
    playSFX('spit'); spawnPopup(this.head.x, this.head.y - 20, 'PHỤT!', '#bae6fd', 12);
  } else if (sk === 'banana') {
    const bx = clamp(this.hip.x + this.facing * rand(110, 165), WALL_L + 30, WALL_R - 30);
    hazards.push({ kind: 'banana', x: bx, y: getSurf(bx, this.hip.y) - 5, life: 16 });
    spawnPopup(this.head.x, this.head.y - 22, 'ĂN CHUỐI 🍌', '#fef08a', 13);
  }
  return true;
};

Fighter.prototype.fireBeam = function(opp) {
  const a = Math.atan2(opp.chest.y - this.chest.y, opp.chest.x - this.chest.x) + this.aimJ(0.18);
  const bx = this.chest.x + Math.cos(a) * 28, by = this.chest.y + Math.sin(a) * 28;
  const ex = bx + Math.cos(a) * 900, ey = by + Math.sin(a) * 900;
  beams.push({ x1: bx, y1: by, x2: ex, y2: ey, color: this.color, life: 0.36 });
  for (const n of this.nodes) addV(n, -Math.cos(a) * 9, -Math.sin(a) * 6);
  playSFX('laser'); shake = Math.max(shake, 12);
  for (const f of fighters) {
    if (f !== this && !f.dead && !Registry.isFriendly(this, f) && distToSeg(f.chest.x, f.chest.y, bx, by, ex, ey) < 38 * f.scale) {
      dealDamage(this, f, this.stat('damage') * 1.9, f.chest.x, f.chest.y, Math.cos(a) * 15, Math.sin(a) * 10 - 4, true, 'hit', 'CHƯỞNG!', 'torso', false);
    }
  }
  for (const dr of dragons) {
    if (!dr.dead && !Registry.isFriendly(this, dr.owner) && distToSeg(dr.x, dr.y, bx, by, ex, ey) < 54) dr.takeDamage(this.stat('damage') * 1.9, this, dr.x, dr.y, true);
  }
  for (const pt of Registry.getActivePets()) {
    if (!pt.dead && !Registry.isFriendly(this, pt.owner) && distToSeg(pt.x, pt.y, bx, by, ex, ey) < 56 && typeof pt.takeDamage === 'function') {
      pt.takeDamage(this.stat('damage') * 1.9, this, pt.x, pt.y, true);
    }
  }
};

Fighter.prototype.fireRanged = function(opp, wid) {
  const isGun = ['pistol', 'shotgun', 'rifle', 'bazooka', 'flamethrower', 'glueGun', 'shrinkGun', 'snakeGun', 'silverPistol'].includes(wid);
  if (isGun && opp.skills && opp.skills.has('superLuck') && Math.random() < 0.35) {
    dealDamage(opp, this, 5, this.rHand.x, this.rHand.y, -this.facing * 7, -4, false, 'gun', 'KẸT ĐẠN!', 'rArm', true);
    this.weaponCd = 1.1; return;
  }
  const w = WMAP[wid], aimHead = this.assassinStealth;
  if (Registry.runFireRanged(this, opp, wid)) return;
  const tx = aimHead ? opp.head.x : opp.chest.x, ty = aimHead ? opp.head.y : opp.chest.y;
  const a = Math.atan2(ty - this.rHand.y, tx - this.rHand.x) + (aimHead ? 0 : this.aimJ(0.28)) + (opp.isInvisible && opp.isInvisible() ? rand(-0.55, 0.55) : 0);
  const mx = this.rHand.x + Math.cos(a) * 20, my = this.rHand.y + Math.sin(a) * 20;
  let dmg = this.stat('damage') * w.dmg * (this.weaponUpgraded ? 3 : 1);
  let isAssassinShot = false;
  if (this.assassinStealth && this.skills.has('assassin')) {
    this.assassinStealth = false; this.timeSinceHit = 0; dmg *= 2; isAssassinShot = true;
    spawnPopup(this.head.x, this.head.y - 28, 'ÁM SÁT ×2!', '#c084fc', 15);
  }

  // v13: Thánh Cung — đạn đuổi, 5% thường / 10% crit
  if (wid === 'divineBow') {
    if (!this.divineBowShield) {
      this.divineBowShield = true;
      spawnRing(this.chest.x, this.chest.y, '#fef08a', 60, 4);
    }
    const isCritArrow = isAssassinShot || Math.random() < (this.stat('critRate') + (w.critBonus || 0)) / 100;
    projectiles.push({ kind: 'divineArrow', x: mx, y: my, vx: Math.cos(a) * 24, vy: Math.sin(a) * 24, owner: this, target: opp, homing: true, isCritArrow, life: 3.0, color: isCritArrow ? '#fde047' : '#fef9c3', r: isCritArrow ? 10 : 8, dmg: 0, trail: [], assassinShot: isAssassinShot });
    playSFX('divineHit');
  } else if (wid === 'snakeGun') {
    if (snakes.length < 10 && !isGravityRoom) {
      snakes.push({ x: mx, y: my, vx: Math.cos(a) * 9, vy: Math.sin(a) * 9 - 2, life: 14, biteCd: 0.5, phase: rand(0, 6), dmg: Math.max(3, this.stat('damage') * 0.42), owner: this });
      spawnPopup(this.head.x, this.head.y - 22, 'PHÓNG RẮN!', '#4ade80', 12); playSFX('spit');
    }
  } else if (wid === 'pencil') {
    const dr = Math.random();
    if (dr < 0.35 && !isGravityRoom) { drawnWalls.push({ x: clamp(this.hip.x + this.facing * 85, WALL_L + 40, WALL_R - 40), y: FLOOR - 110, w: 20, h: 110, life: 9 }); spawnPopup(this.head.x, this.head.y - 24, '✏ VẼ TƯỜNG!', '#fde047', 13); }
    else if (dr < 0.7) { projectiles.push({ kind: 'rocket', x: opp.hip.x, y: CEIL + 50, vx: 0, vy: 12, owner: this, life: 2.5, color: '#facc15', r: 10, dmg: dmg * 1.8, fireBurn: true }); spawnPopup(this.head.x, this.head.y - 24, '✏ VẼ BOM!', '#fde047', 13); }
    else if (!isGravityRoom) { spikes.push({ x: opp.hip.x, y: FLOOR, h: 0, targetH: 74, delay: 0, life: 1, owner: this, hitSet: new Set() }); spawnPopup(this.head.x, this.head.y - 24, '✏ VẼ GAI!', '#fde047', 13); }
  } else if (wid === 'shuriken') {
    const big = Math.random() < 0.24;
    projectiles.push({ kind: 'shuriken', x: mx, y: my, vx: Math.cos(a) * (big ? 13 : 19), vy: Math.sin(a) * (big ? 13 : 19), owner: this, life: 2.6, color: big ? '#fde047' : '#cbd5e1', r: big ? 22 : 9, dmg: big ? dmg * 2.2 : dmg, rot: 0, big, trail: [], assassinShot: isAssassinShot });
    playSFX('slipper'); if (big) spawnPopup(this.head.x, this.head.y - 22, 'ĐẠI SHURIKEN!', '#fde047', 13);
  } else if (wid === 'shrinkGun') {
    projectiles.push({ kind: 'shrinkRay', x: mx, y: my, vx: Math.cos(a) * 20, vy: Math.sin(a) * 20, owner: this, life: 1.8, color: '#e879f9', r: 7, dmg, trail: [], assassinShot: isAssassinShot });
    playSFX('repulsor');
  } else if (wid === 'bow') {
    projectiles.push({ kind: 'arrow', x: mx, y: my, vx: Math.cos(a) * 16, vy: Math.sin(a) * 16 - 2.2, owner: this, life: 3, color: '#e2e8f0', r: 4, dmg, assassinShot: isAssassinShot });
    playSFX('spit');
  } else if (wid === 'pistol') {
    projectiles.push({ kind: 'bullet', x: mx, y: my, vx: Math.cos(a) * 21, vy: Math.sin(a) * 21, owner: this, life: 1.8, color: '#fde047', r: 3.5, dmg, assassinShot: isAssassinShot });
    playSFX('gun');
  } else if (wid === 'shotgun') {
    for (let i = 0; i < 5; i++) { const ag = a + rand(-0.22, 0.22); projectiles.push({ kind: 'bullet', x: mx, y: my, vx: Math.cos(ag) * rand(17, 21), vy: Math.sin(ag) * rand(17, 21), owner: this, life: 0.7, color: '#fdba74', r: 3.5, dmg, assassinShot: isAssassinShot }); }
    playSFX('shotgun'); shake = Math.max(shake, 8);
  } else if (wid === 'rifle') {
    projectiles.push({ kind: 'bullet', x: mx, y: my, vx: Math.cos(a) * 23, vy: Math.sin(a) * 23, owner: this, life: 1.8, color: '#fef08a', r: 3.5, dmg, assassinShot: isAssassinShot });
    playSFX('gun'); if (this.burstLeft <= 0) { this.burstLeft = 2; this.burstTimer = 0.11; }
  } else if (wid === 'flamethrower') {
    if (projectiles.length < 75) {
      const ag = a + rand(-0.16, 0.16);
      projectiles.push({ kind: 'flame', x: mx, y: my, vx: Math.cos(ag) * rand(10, 14), vy: Math.sin(ag) * rand(10, 14), owner: this, life: 0.42, color: '#fb923c', r: 9, dmg: dmg * 1.4 });
    }
    playSFX('flame');
  } else if (wid === 'glueGun') {
    projectiles.push({ kind: 'glue', x: mx, y: my, vx: Math.cos(a) * 14, vy: Math.sin(a) * 14 - 2, owner: this, life: 2, color: '#a3e635', r: 6.5, dmg: 2 });
    playSFX('spit');
  } else if (wid === 'bazooka') {
    projectiles.push({ kind: 'rocket', x: mx, y: my, vx: Math.cos(a) * 12.5, vy: Math.sin(a) * 12.5, owner: this, life: 3.5, color: '#f97316', r: 9, dmg, fireBurn: true });
    playSFX('shotgun'); shake = Math.max(shake, 10); spawnPopup(mx, my - 18, 'BÙM!', '#fb923c', 13);
  }

  if (['pistol', 'shotgun', 'rifle', 'bazooka'].includes(wid)) spawnSparks(mx, my, Math.cos(a), Math.sin(a), '#fde047', wid === 'shotgun' ? 11 : 6, wid === 'bazooka' ? 10 : 8);
  if (w.recoil && !this.ridingDragon) for (const n of this.nodes) addV(n, -Math.cos(a) * w.recoil * 0.55, -Math.sin(a) * w.recoil * 0.45);
  this.weaponCd = Math.max(wid === 'flamethrower' ? 0.065 : 0.04, w.cd / Math.max(0.5, this.stat('attackSpeed')));
};

Fighter.prototype.launchFromWall = function(opp) {
  const inw = -this.wallSide;
  this.facing = opp.hip.x >= this.hip.x ? 1 : -1;
  const dx = opp.hip.x - this.hip.x, dy = opp.hip.y - this.hip.y, d = Math.hypot(dx, dy) || 1;
  const sp = 13;
  for (const n of this.nodes) {
    addV(n, (dx / d) * sp + inw * 2, (dy / d) * sp - 4);
    if (n.y - n.oy < -8.5) n.oy = n.y + 8.5;
  }
  spawnSparks(this.hip.x + this.wallSide * 18, this.hip.y, inw, -0.3, '#e2e8f0', 12, 9);
  this.startAttack('dropKick');
};

Fighter.prototype.jump = function(vx, vy) {
  for (const n of this.nodes) addV(n, vx * 0.45, vy * 0.94);
  this.jumpCooldown = 0.45;
  if (!isGravityRoom) spawnParts(this.hip.x, this.hip.y + 44 * this.scale, 'rgba(203,213,225,0.68)', 7, 3.8, 16, 4);
};

Fighter.prototype.startAttack = function(type) {
  this.state = 'ATTACK'; this.attackType = type; this.attackHit = false; this.attackAimOff = this.aimJ(0.28) * 32;
  const durs = {
    jab: 0.30, uppercut: 0.40, launchUpper: 0.44, headbutt: 0.36, kick: 0.40, spinKick: 0.46, dropKick: 0.56,
    slap: 0.30, trip: 0.40, obeseCrush: 0.68, chargedPunch: 0.45,
    dkClaw: 0.24, wolfClaw: 0.28, bloodSpear: 0.46, divinePierce: 0.38,
    sumoPush: 0.34, shoulderRam: 0.38,
  };
  const w = this.getWeapon();
  const baseDur = (type === 'jab' && w.rapid) ? 0.14 : (durs[type] || 0.38);
  this.attackDur = Math.max(0.055, baseDur / Math.max(0.35, this.stat('attackSpeed')));
  this.stateTimer = this.attackDur;

  if (!this.ridingDragon) {
    const gr = this.isGrounded();
    if ((type === 'uppercut' || type === 'launchUpper') && gr && this.jumpCooldown <= 0) {
      for (const n of this.nodes) addV(n, this.facing * 2.5, -4.8);
      this.jumpCooldown = Math.max(this.jumpCooldown, 0.55);
    }
    else if (type === 'headbutt' && gr) for (const n of this.nodes) addV(n, this.facing * 7.5, -1.2);
    else if (type === 'spinKick' && gr) for (const n of this.nodes) addV(n, this.facing * 4.5, -3.0);
    else if (type === 'bloodSpear' || type === 'divinePierce') for (const n of this.nodes) addV(n, this.facing * 14, -1.5);
    else if (type === 'shoulderRam' && gr) for (const n of this.nodes) addV(n, this.facing * 11, -0.8);
    else if (type === 'sumoPush' && gr) for (const n of this.nodes) addV(n, this.facing * 7, -0.4);
  }

  if (this.shadowTimer > 0 && !this.bloodGodActive) {
    this.shadowSlashTimer = 0.28;
    const tgt = fighters.find(f => f.id === this.targetId && !f.dead && !Registry.isFriendly(this, f));
    if (tgt && dist(this.hip.x, this.hip.y, tgt.hip.x, tgt.hip.y) < 145 * this.scale) {
      if (Math.random() < 0.24 && !this.shadowPinTarget && !isGodLike(tgt)) {
        this.shadowPinTarget = tgt; this.shadowPinTimer = 1.3;
        spawnPopup(tgt.head.x, tgt.head.y - 26, 'BÓNG GIỮ TAY!', '#c084fc', 14);
      } else {
        dealDamage(this, tgt, this.stat('damage') * 0.48, tgt.chest.x, tgt.chest.y, this.facing * 6, -2, false, 'slap', 'CÀO!', 'torso', true);
      }
    }
  }
  Registry.runOnAttackSwing(this, type);
};

Fighter.prototype.pushAfterimage = function(alpha) {
  const aCap = gfxLevel === 0 ? 0 : (gfxLevel === 1 ? 6 : (gfxLevel === 3 ? 28 : 20));
  if (aCap <= 0 || Math.hypot(this.hip.x - this.hip.ox, this.hip.y - this.hip.oy) <= 5.5) return;
  while (afterimages.length >= aCap) {
    if (typeof freeAfterimage === 'function') freeAfterimage(afterimages[0]);
    afterimages.shift();
  }
  const a = allocAfterimage();
  a.alpha = Math.min(0.18, alpha);
  a.scale = this.scale;
  a.color = this.defyDashTimer > 0 ? '#fef08a'
    : (this.portalGodActive ? '#38bdf8'
      : (this.bloodGodActive ? '#991b1b'
        : (this.godActive || this.trueGodActive ? '#fef08a'
          : (this.evilActive || this.demonKingActive ? '#a855f7'
            : (this.werewolfActive ? '#ef4444'
              : (this.assassinStealth ? '#c084fc'
                : (this.demonActive ? '#ef4444' : (this.animeActive ? '#fbbf24' : this.color))))))));
  for (let i = 0; i < this.nodes.length; i++) {
    if (!a.pts[i]) a.pts[i] = { x: 0, y: 0 };
    a.pts[i].x = this.nodes[i].x;
    a.pts[i].y = this.nodes[i].y;
  }
  a.pts.length = this.nodes.length;
  a.headR = this.head.r;
  afterimages.push(a);
};
