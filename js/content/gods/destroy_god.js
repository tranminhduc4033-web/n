'use strict';

// ================================================================
// GOD: THẦN HỦY DIỆT (Full trang phục Thần + 3 Quả Cầu + Hủy Diệt ×20)
// WEAPON: LƯỠI HÁI HỦY DIỆT (×2 tốc, luôn trúng, -50% bộ phận, Chém Đôi 15s)
// ================================================================
(() => {
  const worldSlashes = [];
  const destroyBlasts = [];

  function removeOnePart(victim, atk) {
    if (!victim || victim.dead || !victim.parts) return;
    if (victim.pixelTimer > 0) { victim.pixelHp = Math.max(0, victim.pixelHp - victim.pixelMax * 0.25); victim.hp = Math.max(0, Math.round(victim.pixelHp)); checkDeathOrAnime(victim, true); return; }
    const limbs = ['lArm', 'rArm', 'lLeg', 'rLeg'].filter(k => victim.parts[k].hp > 0);
    const pool = limbs.length ? limbs : PART_KEYS.filter(k => victim.parts[k].hp > 0);
    if (!pool.length) return;
    const pk = pool[Math.floor(Math.random() * pool.length)];
    const lost = victim.parts[pk].hp;
    victim.parts[pk].hp = 0;
    victim.parts[pk].broken = true;
    victim.hp = Math.max(0, Math.round(victim.totalHp()));
    if (atk && atk.matchStats) { atk.matchStats.dmgDealt += lost; atk.matchStats.limbsBroken++; }
    if (victim.matchStats) victim.matchStats.dmgTaken += lost;
    const anc = victim.partAnchor(pk);
    spawnRing(anc.x, anc.y, '#c084fc', 90, 6);
    spawnPopup(victim.head.x, victim.head.y - 32, `MẤT ${PART_LABELS[pk].toUpperCase()}!`, '#e879f9', 16);
    playSFX('armorBreak');
    checkDeathOrAnime(victim, true);
  }

  Registry.registerWeapon({
    id: 'destroyScythe',
    name: 'Lưỡi Hái Hủy Diệt',
    type: 'melee',
    range: 84,
    dmg: 2.45,
    kb: 1.55,
    cd: 0.24,
    critBonus: 25,
    holy: true,
    trueCut: true,
    divine: true,
    color: '#c084fc',
    getPowerScore(cfg) {
      return cfg.weapon === 'destroyScythe' ? 115 : 0;
    },
    onCalcStat(fighter, key, val) {
      if (key === 'speed' || key === 'attackSpeed') return val * 2;
      return val;
    },
    onIncomingDamage(atk, def, ctx) {
      if (ctx.phase === 'pre' && atk && atk.weaponId === 'destroyScythe' && ctx.isMeleeBody && !ctx.isDot) {
        ctx.ignoreArmor = true;
        ctx.pierceAll = true;
      }
      return false;
    },
    onHit(attacker, target, dmg, info) {
      if (!attacker || attacker.weaponId !== 'destroyScythe' || !target || target.dead || info.isDot || !info.isMeleeBody) return;
      const pk = info.partKey || 'torso';
      if (target.pixelTimer > 0) { target.pixelHp = Math.max(0, target.pixelHp * 0.5); target.hp = Math.max(0, Math.round(target.pixelHp)); checkDeathOrAnime(target, true); return; }
      const p = target.parts[pk];
      if (p && p.hp > 1) {
        const cut = p.hp * 0.50;
        p.hp = Math.max(0, p.hp - cut);
        target.hp = Math.max(0, Math.round(target.totalHp()));
        spawnPopup(target.head.x, target.head.y - 28, `CẮT -50% ${PART_LABELS[pk].toUpperCase()}!`, '#e879f9', 14);
        checkDeathOrAnime(target, true);
      }
    },
    onUpdatePassive(fighter, all, dt) {
      if (fighter.weaponId !== 'destroyScythe' || fighter.dead || fighter.absoluteStunTimer > 0) return;
      const d = fighter.pluginData;
      d._dsSlashCd = Math.max(0, (d._dsSlashCd === undefined ? 10.0 : d._dsSlashCd) - dt);
      if (d._dsSlashCd <= 0 && all.some(o => o !== fighter && !o.dead && !Registry.isFriendly(fighter, o))) {
        d._dsSlashCd = 12.0;
        worldSlashes.push({ life: 0.9, maxLife: 0.9, owner: fighter });
        flashAlpha = 0.65;
        shake = Math.max(shake, 26);
        playSFX('excalibur');
        spawnPopup(W / 2, CEIL + 80, '⚔ CHÉM ĐÔI THẾ GIỚI (-50% HP)!', '#e879f9', 26);
        for (const en of all) {
          if (en === fighter || en.dead || Registry.isFriendly(fighter, en)) continue;
          const loss = en.totalMaxHp() * 0.50;
          const maxTot = Math.max(1, en.totalMaxHp());
          for (const p of Object.values(en.parts)) p.hp = Math.max(0, p.hp - loss * (p.max / maxTot));
          if (en.pixelTimer > 0) { en.pixelHp = Math.max(0, en.pixelHp - loss); en.hp = Math.max(0, Math.round(en.pixelHp)); }
          else en.hp = Math.max(0, Math.round(en.totalHp()));
          en.hurtFlash = 1;
          en.lastAttackerId = fighter.id;
          checkDeathOrAnime(en, true);
        }
      }
    },
    onDrawWeapon(ctx, fighter, w, s) {
      setGlow(ctx, '#c084fc', 22);
      ctx.strokeStyle = '#1e1b4b';
      ctx.lineWidth = 5 * s;
      ctx.beginPath();
      ctx.moveTo(-22 * s, 0);
      ctx.lineTo(w.range * s, 0);
      ctx.stroke();

      ctx.fillStyle = '#090514';
      ctx.strokeStyle = '#e879f9';
      ctx.lineWidth = 2.4 * s;
      ctx.beginPath();
      ctx.moveTo(w.range * s, -2 * s);
      ctx.quadraticCurveTo(w.range * s + 18 * s, 28 * s, w.range * s - 42 * s, 38 * s);
      ctx.quadraticCurveTo(w.range * s - 10 * s, 18 * s, w.range * s - 14 * s, -2 * s);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    },
  });

  Registry.registerSkill({
    id: 'destroyGod',
    name: 'Thần Hủy Diệt',
    cat: 'evolution',
    mp: 0,
    cd: 999,
    passive: true,
    deathExcl: true,
    getPowerScore(cfg) {
      return cfg.skills.includes('destroyGod') ? 190 : 0;
    },
    onStartMatch() {
      worldSlashes.length = 0;
      destroyBlasts.length = 0;
    },
    onInitFighter(fighter) {
      fighter.pluginData._dgWaiting = false;
      fighter.pluginData._dgWaitTimer = 0;
      fighter.pluginData._dgActive = false;
      fighter.pluginData._dgUsed = false;
      fighter.pluginData._dgOrbs = [0, 0, 0];
      fighter.pluginData._dgBlastCd = 25.0;
    },
    isGodActive(fighter) {
      return !!(fighter && fighter.pluginData && fighter.pluginData._dgActive);
    },
    isWaitingRevive(fighter) {
      return !!(fighter && fighter.pluginData && fighter.pluginData._dgWaiting);
    },
    isZeroGrav(fighter) {
      return !!(fighter && fighter.pluginData && fighter.pluginData._dgActive);
    },
    onDeath(victim) {
      if (victim.skills.has('destroyGod') && !victim.pluginData._dgUsed) {
        victim.pluginData._dgWaiting = true;
        victim.pluginData._dgWaitTimer = 3.0;
        spawnPopup(victim.head.x, victim.head.y - 28, '...THẦN HỦY DIỆT...', '#e879f9', 17);
        return true;
      }
      return false;
    },
    onCalcStat(fighter, key, val) {
      if (fighter.pluginData._dgActive && ['damage', 'speed', 'attackSpeed', 'defense', 'critRate', 'critDamage'].includes(key)) {
        return val * 2;
      }
      return val;
    },
    onUpdatePassive(fighter, all, dt) {
      const d = fighter.pluginData;
      if (d._dgWaiting && fighter.dead) {
        if (fighter.voidDead) { d._dgWaiting = false; return; }
        d._dgWaitTimer -= dt;
        if (d._dgWaitTimer <= 0) {
          d._dgWaiting = false;
          d._dgUsed = true;
          d._dgActive = true;
          d._dgOrbs = [0, 0, 0];
          d._dgBlastCd = 14.0;
          fighter.dead = false;
          fighter.healAllPartsFull();
          fighter.weaponId = 'destroyScythe';
          fighter.scale = fighter.calcScale();
          fighter.updateBoneLens();
          fighter.stun = 0;
          fighter.state = 'RUN';
          if (koTimer > 0 && all.some(o => o !== fighter && !o.dead && !Registry.isFriendly(fighter, o))) { koTimer = 0; winnerText = ''; }
          flashAlpha = 0.85;
          shake = 26;
          playSFX('demon');
          spawnRing(fighter.hip.x, fighter.hip.y, '#c084fc', 340, 16);
          spawnPopup(fighter.head.x, fighter.head.y - 38, '💥 THẦN HỦY DIỆT GIÁNG LÂM!', '#e879f9', 22);
        }
        return;
      }
      if (!d._dgActive || fighter.dead) return;

      for (let i = 0; i < 3; i++) {
        if (d._dgOrbs[i] > 0) d._dgOrbs[i] = Math.max(0, d._dgOrbs[i] - dt);
      }
      for (const o of all) {
        if (o === fighter || o.dead || Registry.isFriendly(fighter, o)) continue;
        if (dist(o.chest.x, o.chest.y, fighter.chest.x, fighter.chest.y) < 62 * fighter.scale) {
          const idx = d._dgOrbs.findIndex(t => t <= 0);
          if (idx >= 0) {
            d._dgOrbs[idx] = 20.0;
            removeOnePart(o, fighter);
          }
        }
      }
      d._dgBlastCd = Math.max(0, (d._dgBlastCd || 0) - dt);
      if (d._dgBlastCd <= 0 && fighter.absoluteStunTimer <= 0 && all.some(o => o !== fighter && !o.dead && !Registry.isFriendly(fighter, o))) {
        d._dgBlastCd = 25.0;
        queueCam({ type: 'destroyBlast', fighter, timer: 1.9, maxTimer: 1.9 });
        playSFX('demon');
        spawnPopup(fighter.head.x, fighter.head.y - 40, 'HỦY DIỆT (×20 CHUẨN)!!', '#f43f5e', 24);
      }
    },
    onFocusCamDone(done) {
      if (done.type !== 'destroyBlast' || !done.fighter || done.fighter.dead) return;
      const f = done.fighter;
      destroyBlasts.push({ x: W / 2, y: H * 0.54, life: 1.15, maxLife: 1.15 });
      projectiles.length = 0;
      nets.length = 0;
      spiderWebs.length = 0;
      for (const c of cocoons) {
        c.life = 0;
        if (c.target && c.target.inCocoon === c) c.target.inCocoon = null;
      }
      cocoons.length = 0;
      darkSpheres.length = 0;
      snakes.length = 0;
      miniSoldiers.length = 0;
      hazards.length = 0;
      damageTilesAt(W / 2, FLOOR, W, 5000);
      flashAlpha = 0.95;
      shake = 34;
      playSFX('nuke');
      spawnRing(W / 2, H / 2, '#e879f9', 760, 22);
      const selfCost = f.totalMaxHp() * 0.15;
      const sTot = Math.max(1, f.totalMaxHp());
      for (const p of Object.values(f.parts)) p.hp = Math.max(1, p.hp - selfCost * (p.max / sTot));
      f.hp = Math.max(1, Math.round(f.totalHp()));
      const dmg = f.stat('damage') * 20;
      for (const en of fighters) {
        if (en === f || en.dead || Registry.isFriendly(f, en)) continue;
        dealDamage(f, en, dmg, en.chest.x, en.chest.y, (en.hip.x >= f.hip.x ? 1 : -1) * 28, -16, true, 'explode', 'HỦY DIỆT!!', 'torso', false, false, true, true, false, false, false, 0, true);
      }
      for (const dr of dragons) {
        if (!dr.dead && dr.owner !== f) dr.takeDamage(dmg, f, dr.x, dr.y, true);
      }
      for (const p of Registry.getActivePets()) {
        if (p.owner !== f && typeof p.takeDamage === 'function') p.takeDamage(dmg, f, p.x, p.y, true);
      }
    },
    onIncomingDamage(atk, def, ctx) {
      if (ctx.phase !== 'pre' || !def || !def.pluginData || !def.pluginData._dgActive || ctx.isDot || ctx.pierceAll) return false;
      const orbs = def.pluginData._dgOrbs;
      const idx = orbs ? orbs.findIndex(t => t <= 0) : -1;
      if (idx >= 0) {
        orbs[idx] = 20.0;
        spawnRing(def.chest.x, def.chest.y, '#e879f9', 110, 9);
        spawnPopup(def.head.x, def.head.y - 30, 'QUẢ CẦU CHẮN!', '#c084fc', 14);
        playSFX('block');
        if (atk && atk !== def && !atk.dead && !atk.isDragonProxy) removeOnePart(atk, def);
        ctx.cancel = true;
        return true;
      }
      return false;
    },
    onUpdateWorld(dt) {
      for (let i = worldSlashes.length - 1; i >= 0; i--) {
        worldSlashes[i].life -= dt;
        if (worldSlashes[i].life <= 0) worldSlashes.splice(i, 1);
      }
      for (let i = destroyBlasts.length - 1; i >= 0; i--) {
        destroyBlasts[i].life -= dt;
        if (destroyBlasts[i].life <= 0) destroyBlasts.splice(i, 1);
      }
    },
    onDrawBackground(ctx) {
      const hasDG = fighters.some(f => f.pluginData && f.pluginData._dgActive && !f.dead);
      if (!hasDG) return false;
      const g = ctx.createRadialGradient(W / 2, H * 0.45, 40, W / 2, H / 2, 760);
      g.addColorStop(0, 'rgba(134,25,143,.75)');
      g.addColorStop(0.55, 'rgba(59,7,100,.88)');
      g.addColorStop(1, 'rgba(9,2,18,.98)');
      ctx.fillStyle = g;
      ctx.fillRect(WALL_L, CEIL, WALL_R - WALL_L, FLOOR - CEIL);
      return true;
    },
    onDrawWorld(ctx) {
      for (const ws of worldSlashes) {
        const a = clamp(ws.life / ws.maxLife, 0, 1);
        ctx.save();
        ctx.globalAlpha = a;
        setGlow(ctx, '#e879f9', 34);
        ctx.strokeStyle = '#a855f7';
        ctx.lineWidth = 54 * a;
        ctx.beginPath();
        ctx.moveTo(WALL_L, FLOOR * 0.25);
        for (let k = 1; k <= 12; k++) {
          const f = k / 12;
          ctx.lineTo(WALL_L + (WALL_R - WALL_L) * f, FLOOR * (0.25 + 0.53 * f) + (k % 2 ? -1 : 1) * (8 + (k % 4) * 3) * a);
        }
        ctx.stroke();
        ctx.strokeStyle = '#090214';
        ctx.lineWidth = 22 * a;
        ctx.stroke();
        ctx.strokeStyle = '#fdf4ff';
        ctx.lineWidth = 5 * a;
        ctx.stroke();
        ctx.strokeStyle = '#f43f5e';
        ctx.lineWidth = 3 * a;
        for (let k = 1; k <= 7; k++) {
          const f = k / 8, sx = WALL_L + (WALL_R - WALL_L) * f, sy = FLOOR * (0.25 + 0.53 * f);
          ctx.beginPath(); ctx.moveTo(sx, sy);
          ctx.lineTo(sx + rand(-48, 48), sy + (k % 2 ? -75 : 75) * a); ctx.stroke();
        }
        ctx.restore();
      }
      for (const blast of destroyBlasts) {
        const a = clamp(blast.life / blast.maxLife, 0, 1);
        const p = 1 - a;
        const radius = 30 + p * Math.max(W, H) * 0.8;
        ctx.save();
        ctx.globalAlpha = a;
        setGlow(ctx, '#e879f9', 48);
        const g = ctx.createRadialGradient(blast.x, blast.y, radius * 0.08, blast.x, blast.y, radius);
        g.addColorStop(0, 'rgba(5,1,10,.96)');
        g.addColorStop(0.42, 'rgba(147,51,234,.86)');
        g.addColorStop(0.72, 'rgba(244,63,94,.66)');
        g.addColorStop(1, 'rgba(5,1,10,0)');
        ctx.fillStyle = g;
        ctx.beginPath(); ctx.arc(blast.x, blast.y, radius, 0, 6.283); ctx.fill();
        ctx.strokeStyle = '#fdf4ff'; ctx.lineWidth = 5 * a;
        ctx.beginPath(); ctx.arc(blast.x, blast.y, radius * 0.72, 0, 6.283); ctx.stroke();
        ctx.strokeStyle = '#f43f5e'; ctx.lineWidth = 4 * a;
        for (let k = 0; k < 12; k++) {
          const angle = k * 6.283 / 12 + simTime * 0.35;
          const inner = radius * 0.24, outer = radius * (0.82 + (k % 3) * 0.08);
          ctx.beginPath();
          ctx.moveTo(blast.x + Math.cos(angle) * inner, blast.y + Math.sin(angle) * inner);
          ctx.lineTo(blast.x + Math.cos(angle) * outer, blast.y + Math.sin(angle) * outer);
          ctx.stroke();
        }
        ctx.restore();
      }
    },
    onDrawFighter(ctx, f) {
      if (!f.dead && f.isInvisible && f.isInvisible()) ctx.globalAlpha *= 0.14;
      if (!f.pluginData._dgActive || f.voidDead) return;
      const s = f.scale, cx = f.chest.x, cy = f.chest.y + 6 * s;

      // 1. Vòng luân hồi Hakai xoay sau lưng
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(f.dead ? 0.4 : simTime * 1.4);
      setGlow(ctx, '#e879f9', f.dead ? 10 : 22);
      ctx.strokeStyle = 'rgba(232,121,249,.65)';
      ctx.lineWidth = 3 * s;
      ctx.setLineDash([12 * s, 9 * s]);
      ctx.beginPath(); ctx.arc(0, 0, 48 * s, 0, 6.283); ctx.stroke();
      ctx.setLineDash([]);
      for (let k = 0; k < 6; k++) {
        const a = (k * Math.PI) / 3;
        ctx.fillStyle = k % 2 === 0 ? '#f43f5e' : '#c084fc';
        ctx.beginPath();
        ctx.arc(Math.cos(a) * 48 * s, Math.sin(a) * 48 * s, 4 * s, 0, 6.283);
        ctx.fill();
      }
      ctx.restore();

      // 2. Cánh Hủy Diệt tím-đỏ
      const flap = f.dead ? 0 : Math.sin(simTime * 6) * 9 * s;
      for (const dir of [-1, 1]) {
        ctx.save();
        ctx.translate(cx + dir * 7 * s, cy - 10 * s);
        setGlow(ctx, '#c084fc', f.dead ? 8 : 16);
        const wg = ctx.createLinearGradient(0, 0, dir * 88 * s, 0);
        wg.addColorStop(0, 'rgba(30,6,58,.94)');
        wg.addColorStop(0.6, 'rgba(147,51,234,.75)');
        wg.addColorStop(1, 'rgba(244,63,94,.25)');
        ctx.fillStyle = wg;
        ctx.strokeStyle = '#e879f9';
        ctx.lineWidth = 2.2 * s;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.quadraticCurveTo(dir * 45 * s, -48 * s + flap, dir * 92 * s, -16 * s + flap);
        ctx.lineTo(dir * 68 * s, 10 * s);
        ctx.lineTo(dir * 74 * s, 30 * s);
        ctx.lineTo(dir * 32 * s, 18 * s);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }

      // 3. Áo choàng Thần Hủy Diệt
      ctx.save();
      ctx.fillStyle = '#3b0764';
      ctx.strokeStyle = '#facc15';
      ctx.lineWidth = 2 * s;
      ctx.beginPath();
      ctx.moveTo(f.chest.x, f.chest.y - 4 * s);
      ctx.lineTo(f.chest.x - f.facing * (34 + (f.dead ? 0 : Math.sin(simTime * 9) * 5)) * s, f.hip.y + 38 * s);
      ctx.lineTo(f.chest.x - f.facing * 8 * s, f.hip.y + 42 * s);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();

      // 4. Giáp ngực Thần Hủy Diệt + Ấn ký Hakai
      ctx.save();
      const tx = (f.hip.x + f.chest.x) * 0.5, ty = (f.hip.y + f.chest.y) * 0.5;
      ctx.translate(tx, ty);
      ctx.rotate(Math.atan2(f.chest.y - f.hip.y, f.chest.x - f.hip.x) + Math.PI / 2);
      ctx.fillStyle = '#1e1b4b';
      ctx.strokeStyle = '#facc15';
      ctx.lineWidth = 2.2 * s;
      ctx.beginPath();
      ctx.roundRect(-12 * s, -16 * s, 24 * s, 32 * s, 4 * s);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#e879f9';
      setGlow(ctx, '#e879f9', 14);
      ctx.beginPath();
      ctx.moveTo(0, -8 * s); ctx.lineTo(6 * s, 0); ctx.lineTo(0, 8 * s); ctx.lineTo(-6 * s, 0);
      ctx.closePath();
      ctx.fill();
      ctx.restore();

      // 5. Vương miện (xoay theo góc đầu) & Mắt đỏ (chỉ vẽ khi còn sống)
      const headAng = Math.atan2(f.head.y - f.chest.y, f.head.x - f.chest.x) + Math.PI / 2;
      ctx.save();
      ctx.translate(f.head.x, f.head.y);
      ctx.rotate(headAng);
      ctx.fillStyle = '#facc15';
      ctx.strokeStyle = '#7e22ce';
      ctx.lineWidth = 1.6 * s;
      ctx.beginPath();
      ctx.moveTo(-10 * s, -f.head.r * 0.7);
      ctx.lineTo(-14 * s, -f.head.r - 14 * s);
      ctx.lineTo(-4 * s, -f.head.r * 0.85);
      ctx.lineTo(0, -f.head.r - 18 * s);
      ctx.lineTo(4 * s, -f.head.r * 0.85);
      ctx.lineTo(14 * s, -f.head.r - 14 * s);
      ctx.lineTo(10 * s, -f.head.r * 0.7);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      if (!f.dead) {
        ctx.fillStyle = '#f43f5e';
        setGlow(ctx, '#e879f9', 12);
        ctx.beginPath();
        ctx.arc(f.facing * 5 * s, 3 * s, 3.2 * s, 0, 6.283);
        ctx.fill();
      }
      ctx.restore();

      // 6. 3 Quả Cầu Hủy Diệt (ẩn khi chết)
      if (!f.dead) {
        const orbs = f.pluginData._dgOrbs || [];
        for (let i = 0; i < 3; i++) {
          if (orbs[i] > 0) continue;
          const a = simTime * 3.4 + (i * Math.PI * 2) / 3;
          const ox = cx + Math.cos(a) * 60 * s;
          const oy = cy + Math.sin(a) * 46 * s;
          ctx.save();
          setGlow(ctx, '#e879f9', 24);
          const og = ctx.createRadialGradient(ox, oy, 2, ox, oy, 13 * s);
          og.addColorStop(0, '#090514');
          og.addColorStop(0.55, '#7e22ce');
          og.addColorStop(1, '#f43f5e');
          ctx.fillStyle = og;
          ctx.beginPath();
          ctx.arc(ox, oy, 12.5 * s, 0, 6.283);
          ctx.fill();
          ctx.strokeStyle = '#fdf4ff';
          ctx.lineWidth = 2 * s;
          ctx.beginPath();
          ctx.arc(ox, oy, 14 * s, simTime * 6 + i, simTime * 6 + i + 3.6);
          ctx.stroke();
          ctx.restore();
        }
      }
    },
    onDrawCutscene(ctx, fc, t) {
      if (fc.type !== 'destroyBlast') return false;
      const f = fc.fighter, bx = f.rHand.x, by = f.rHand.y - 38 * f.scale;
      const r = 18 + t * 54;
      ctx.save();
      ctx.fillStyle = `rgba(26,4,46,${0.45 + t * 0.35})`;
      ctx.fillRect(-1000, 0, W + 2000, H);
      setGlow(ctx, '#e879f9', 36);
      const g = ctx.createRadialGradient(bx, by, r * 0.3, bx, by, r * 1.9);
      g.addColorStop(0, '#05010a'); g.addColorStop(0.55, '#9333ea'); g.addColorStop(0.8, '#f43f5e'); g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(bx, by, r * 1.9, 0, 6.283); ctx.fill();
      ctx.strokeStyle = '#c084fc'; ctx.lineWidth = 3;
      for (let k = 0; k < 8; k++) {
        const a = simTime * 4 + k * 6.283 / 8;
        ctx.beginPath(); ctx.moveTo(bx + Math.cos(a) * r * 2.8, by + Math.sin(a) * r * 2.8);
        ctx.lineTo(bx + Math.cos(a) * r * 1.35, by + Math.sin(a) * r * 1.35); ctx.stroke();
      }
      ctx.fillStyle = '#05010a'; ctx.strokeStyle = '#fdf4ff'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(bx, by, r * 0.55, 0, 6.283); ctx.fill(); ctx.stroke();
      ctx.restore();
      return true;
    },
    getHUDTags(fighter) {
      if (!fighter.pluginData._dgActive) return '';
      const ready = (fighter.pluginData._dgOrbs || []).filter(t => t <= 0).length;
      return ` 🟣(${ready}/3)`;
    },
  });
})();
