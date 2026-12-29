'use strict';

(() => {
  // Toàn bộ màu dễ nhìn rõ trên nền tối (đã bỏ màu đen chìm nền)
  const COATS = [
    { main: '#92400e', dark: '#5c2408', mane: '#1c1917' }, // Nâu hạt dẻ
    { main: '#b45309', dark: '#78350f', mane: '#291205' }, // Nâu vàng
    { main: '#d6d3d1', dark: '#94a3b8', mane: '#475569' }, // Bạch mã xám
    { main: '#f1f5f9', dark: '#cbd5e1', mane: '#64748b' }, // Ngựa trắng bạc
    { main: '#a16207', dark: '#713f12', mane: '#451a03' }, // Vàng đồng
  ];

  Registry.registerSkill({
    id: 'horseRider',
    name: 'Kỵ Binh',
    cat: 'basic',
    group: 'summon',
    mp: 0,
    cd: 999,
    passive: true,
    getPowerScore(cfg) { return cfg.skills.includes('horseRider') ? 1400 : 0; },
    onInitFighter(f) {
      const hp = Math.max(160, Math.round(f.totalMaxHp() * 0.65));
      const coat = COATS[Math.floor(Math.random() * COATS.length)];
      f.pluginData._horse = {
        hp, maxHp: hp,
        x: f.hip.x, y: isGravityRoom ? f.hip.y : FLOOR - 42,
        dir: f.facing || 1,
        phase: rand(0, 6),
        coat,
        hitCd: {},
        chargeFlipCd: 0,
      };
    },
    onCalcStat(f, key, val) {
      if (f && f.pluginData && f.pluginData._horse && key === 'speed') return val * 1.65;
      return val;
    },
    onIncomingDamage(atk, def, ctx) {
      if (ctx.phase !== 'scale' || !def || !def.pluginData || !def.pluginData._horse || ctx.isDot) return false;
      const h = def.pluginData._horse;
      const antiCav = atk && ['spear', 'divineSpear', 'giantCleaver'].includes(atk.weaponId);
      const toHorse = ctx.dmg * (antiCav ? 1.8 : 0.60);
      ctx.dmg *= (antiCav ? 0.8 : 0.40);
      h.hp = Math.max(0, h.hp - toHorse);
      if (h.hp <= 0) {
        def.pluginData._horse = null;
        for (const n of def.nodes) addV(n, (atk ? Math.sign(def.hip.x - atk.hip.x) : -def.facing) * 10, -11);
        if (!isGodLike(def)) def.stun = Math.max(def.stun, 0.45);
        spawnParts(h.x, h.y, h.coat.main, 16, 8, 22, 4);
        playSFX('roar');
        spawnPopup(def.head.x, def.head.y - 34, antiCav ? '⚔️ GIÁO ĐÂM NGÃ NGỰA!' : '🐎 NGỰA GỤC!', '#fca5a5', 15);
      }
      return false;
    },
    onUpdatePassive(f, all, dt) {
      const h = f.pluginData._horse;
      if (!h || f.dead || koTimer > 0 || winnerText !== '') return;
      if (f.ridingDragon || isGravityRoom || f.inCocoon || f.inIronMaiden || f.pinnedWallTimer > 0) return;

      h.chargeFlipCd = Math.max(0, h.chargeFlipCd - dt);
      for (const k in h.hitCd) h.hitCd[k] = Math.max(0, h.hitCd[k] - dt);

      const opp = f.pickTarget(all);
      const w = f.getWeapon();
      const isRanged = w && w.type === 'ranged';
      if (opp && !opp.dead) {
        const dx = opp.hip.x - h.x;
        if (isRanged) {
          if (Math.abs(dx) < 190 && h.chargeFlipCd <= 0) { h.dir = dx >= 0 ? -1 : 1; h.chargeFlipCd = 1.0; }
          else if (Math.abs(dx) > 420 && h.chargeFlipCd <= 0) { h.dir = dx >= 0 ? 1 : -1; h.chargeFlipCd = 0.8; }
        } else if (Math.sign(dx) !== h.dir && Math.abs(dx) > 190 && h.chargeFlipCd <= 0) {
          h.dir = dx >= 0 ? 1 : -1;
          h.chargeFlipCd = 0.9;
        }
      }
      const spd = clamp(5.8 * Math.max(0.6, Math.min(2.0, f.baseStats.speed)), 3.8, 12);
      if (isVoidMap && !hasSolidFloorAt(h.x + h.dir * 35)) h.dir = -h.dir;
      h.x += h.dir * spd;
      if (h.x <= WALL_L + 65) { h.x = WALL_L + 65; h.dir = 1; h.chargeFlipCd = 0.6; }
      if (h.x >= WALL_R - 65) { h.x = WALL_R - 65; h.dir = -1; h.chargeFlipCd = 0.6; }
      h.y = FLOOR - 42;
      h.phase += dt * spd * 2.1;
      f.facing = h.dir;

      for (const o of all) {
        if (o === f || o.dead || Registry.isFriendly(f, o) || (h.hitCd[o.id] || 0) > 0) continue;
        if (dist(h.x + h.dir * 28, h.y - 6, o.chest.x, o.chest.y) < 52 * o.scale) {
          h.hitCd[o.id] = 0.85;
          const lance = ['spear', 'divineSpear', 'giantCleaver'].includes(f.weaponId);
          dealDamage(f, o, f.stat('damage') * (lance ? 1.65 : 1.05), o.chest.x, o.chest.y, h.dir * 18, -9, true, 'hit', lance ? '🐎 KỴ THƯƠNG CRIT!' : '🐎 HÚC NGỰA!', 'torso', true, true, false, lance);
        }
      }
    },
    onApplyRagdoll(f) {
      const h = f.pluginData._horse;
      if (!h || f.dead || f.stun > 0 || f.ridingDragon || isGravityRoom || f.inCocoon || f.inIronMaiden || f.pinnedWallTimer > 0) return false;
      const s = f.scale, fl = h.dir, bob = Math.abs(Math.sin(h.phase)) * 3.5;

      // Ghim chắc hông kỵ sĩ ngồi đúng yên ngựa (không bao giờ bị văng lơ lửng khỏi ngựa!)
      const seatX = h.x - fl * 2;
      const seatY = h.y - 16 - bob;
      f.shiftPosition((seatX - f.hip.x) * 0.72, (seatY - f.hip.y) * 0.72);

      // Tư thế ngồi cưỡi chuẩn tỷ lệ xương (đùi 28px -> cẳng chân 28px gập xuống bàn đạp)
      const kneeX = seatX + fl * 18 * s;
      const kneeY = seatY + 17 * s;
      const footX = seatX + fl * 10 * s;
      const footY = seatY + 42 * s;

      pullW(f.hip, seatX, seatY, 0.52, 0.36);
      pullRel(f.chest, f.hip, seatX + fl * 5 * s, seatY - 33 * s, 0.34, 0.3, 0.4);
      pullRel(f.head, f.chest, f.chest.x + fl * 3 * s, f.chest.y - 21 * s, 0.32, 0.3, 0.35);

      if (f.canUse('lLeg')) {
        pullW(f.lKnee, kneeX - fl * 2 * s, kneeY, 0.35, 0.25);
        pullW(f.lFoot, footX - fl * 2 * s, footY, 0.38, 0.25);
      }
      if (f.canUse('rLeg')) {
        pullW(f.rKnee, kneeX, kneeY, 0.35, 0.25);
        pullW(f.rFoot, footX, footY, 0.38, 0.25);
      }
      // Tay trái cầm dây cương
      if (f.canUse('lArm')) pullRel(f.lHand, f.chest, h.x + fl * 20, h.y - 24 - bob, 0.3, 0.24, 0.2);

      // Tay phải vung vũ khí khi tấn công, còn bình thường cầm vũ khí chĩa tới trước
      if (f.canUse('rArm')) {
        if (f.state === 'ATTACK') {
          const t = 1 - f.stateTimer / Math.max(0.05, f.attackDur);
          const thrust = t < 0.22 ? -10 : (t < 0.72 ? 46 : 16);
          pullRel(f.rHand, f.chest, f.chest.x + fl * thrust * s, f.chest.y - 4 * s, 0.42, 0.26, 0.2);
        } else {
          pullRel(f.rHand, f.chest, f.chest.x + fl * 26 * s, f.chest.y + 4 * s, 0.28, 0.24, 0.2);
        }
      }
      return true;
    },
    onDrawWorld(ctx) {
      for (const f of fighters) {
        const h = f.pluginData && f.pluginData._horse;
        if (!h || f.dead || f.voidDead) continue;
        const z = (typeof TabsMode !== 'undefined' && TabsMode.active && f.pluginData._zOff) ? f.pluginData._zOff * 0.4 : 0;
        const bob = Math.abs(Math.sin(h.phase)) * 3.5;
        const c = h.coat;
        const teamCol = f.color || '#38bdf8';

        const drawLeg = (hipX, hipY, ph, isBack, isFront) => {
          const swing = Math.sin(ph);
          const lift = Math.max(0, Math.cos(ph));
          const kneeA = swing * 0.45 + (isFront ? 0.05 : -0.15);
          const kx = hipX + Math.sin(kneeA) * 19;
          const ky = hipY + Math.cos(kneeA) * 18 - lift * 4;
          const fx = kx + Math.sin(kneeA - (isFront ? 0.25 + lift * 0.6 : -0.25 + lift * 0.5)) * 18;
          const fy = Math.min(41, ky + 19 - lift * 5);

          ctx.strokeStyle = isBack ? c.dark : c.main;
          ctx.lineWidth = isBack ? 6.5 : 7.5;
          ctx.lineCap = 'round';
          ctx.lineJoin = 'round';
          ctx.beginPath();
          ctx.moveTo(hipX, hipY);
          ctx.lineTo(kx, ky);
          ctx.lineTo(fx, fy);
          ctx.stroke();

          // Móng ngựa đen
          ctx.fillStyle = '#0f172a';
          ctx.fillRect(fx - 3.5, fy - 1, 7.5, 4.5);
        };

        ctx.save();
        ctx.translate(h.x, h.y + z - bob);
        if (h.dir === -1) ctx.scale(-1, 1);

        // 1. Đuôi ngựa rậm bay theo nhịp phi
        const wag = Math.sin(simTime * 11 + f.id) * 6;
        ctx.fillStyle = c.mane;
        ctx.beginPath();
        ctx.moveTo(-27, -10);
        ctx.quadraticCurveTo(-48, -12, -55, 8 + wag);
        ctx.quadraticCurveTo(-43, 12 + wag * 0.5, -28, -2);
        ctx.closePath();
        ctx.fill();

        // 2. Hai chân sau (tối màu tạo chiều sâu)
        drawLeg(-19, 4, h.phase + Math.PI, true, false);
        drawLeg(18, 2, h.phase + 0.5, true, true);

        // 3. Thân ngựa cơ bắp (mông tròn + ngực nở)
        ctx.fillStyle = c.main;
        ctx.strokeStyle = '#0f172a';
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.moveTo(-28, -4);
        ctx.quadraticCurveTo(-26, -22, -4, -18);
        ctx.quadraticCurveTo(18, -22, 28, -8);
        ctx.quadraticCurveTo(34, 6, 18, 12);
        ctx.quadraticCurveTo(0, 10, -22, 12);
        ctx.quadraticCurveTo(-32, 8, -28, -4);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // 4. Cổ ngựa cong mượt + Bờm bay
        ctx.fillStyle = c.main;
        ctx.beginPath();
        ctx.moveTo(16, -12);
        ctx.quadraticCurveTo(22, -32, 34, -39);
        ctx.lineTo(43, -29);
        ctx.quadraticCurveTo(32, -16, 27, 4);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = c.mane;
        ctx.beginPath();
        ctx.moveTo(14, -13);
        ctx.quadraticCurveTo(16, -34, 32, -41);
        ctx.lineTo(31, -33);
        ctx.quadraticCurveTo(22, -26, 19, -11);
        ctx.closePath();
        ctx.fill();

        // 5. Đầu ngựa thon + Mõm + Tai nhọn + Mắt
        ctx.fillStyle = c.main;
        ctx.beginPath();
        ctx.moveTo(31, -38);
        ctx.lineTo(36, -48); // tai
        ctx.lineTo(39, -37);
        ctx.lineTo(54, -29);
        ctx.quadraticCurveTo(56, -23, 50, -21);
        ctx.lineTo(36, -25);
        ctx.lineTo(30, -30);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        // Lỗ mũi & mắt
        ctx.fillStyle = '#0f172a';
        ctx.beginPath(); ctx.arc(51, -25, 1.3, 0, 6.283); ctx.fill();
        ctx.beginPath(); ctx.arc(38, -33, 2, 0, 6.283); ctx.fill();
        ctx.fillStyle = '#fff';
        ctx.beginPath(); ctx.arc(38.6, -33.6, 0.7, 0, 6.283); ctx.fill();

        // 6. Hai chân trước (sáng màu)
        drawLeg(-22, 5, h.phase, false, false);
        drawLeg(15, 4, h.phase + Math.PI + 0.5, false, true);

        // 7. Thảm yên chiến + Đai bụng + Bàn đạp + Dây cương
        ctx.fillStyle = teamCol;
        ctx.strokeStyle = '#fbbf24';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.roundRect(-14, -18, 22, 16, 4);
        ctx.fill(); ctx.stroke();
        // Đai yên & bàn đạp
        ctx.strokeStyle = '#451a03'; ctx.lineWidth = 2.2;
        ctx.beginPath(); ctx.moveTo(-2, -16); ctx.lineTo(-2, 10); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(-2, -6); ctx.lineTo(8, 12); ctx.stroke();
        ctx.strokeStyle = '#cbd5e1'; ctx.lineWidth = 1.8;
        ctx.beginPath(); ctx.arc(8, 13, 3.5, 0, 6.283); ctx.stroke();
        // Dây cương
        ctx.strokeStyle = '#78350f'; ctx.lineWidth = 1.4;
        ctx.beginPath(); ctx.moveTo(49, -22); ctx.quadraticCurveTo(34, -16, 18, -22); ctx.stroke();

        ctx.restore();
      }
    },
    getHUDTags(f) { return f.pluginData && f.pluginData._horse ? ' 🐎' : ''; },
  });
})();