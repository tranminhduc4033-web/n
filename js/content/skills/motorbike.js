'use strict';

// ================================================================
// SKILL: XE MÁY (Phóng Lợn · 100% Crit · Bốc đầu 30% cắm đất nổ 25% toàn thân)
// ================================================================
(() => {
  Registry.registerSkill({
    id: 'motorbike',
    name: 'Xe Máy Phóng Lợn',
    cat: 'advanced',
    mp: 24,
    cd: 14.0,
    getPowerScore(cfg) {
      return cfg.skills.includes('motorbike') ? 44 : 0;
    },
    onInitFighter(f) {
      f.pluginData._moto = null;
    },
    onIncomingDamage(atk, def, ctx) {
      if (ctx.phase === 'pre' && atk && atk.pluginData && atk.pluginData._moto && !ctx.isDot) {
        ctx.forceCrit = true;
      }
      return false;
    },
    onUpdateAI(fighter, all, dt) {
      if (!fighter.skills.has('motorbike') || fighter.dead || fighter.stun > 0 || fighter.absoluteStunTimer > 0) {
        if (fighter.pluginData._moto) fighter.pluginData._moto = null;
        return false;
      }
      const d = fighter.pluginData;
      if (!d._moto) {
        if (!isGravityRoom && !fighter.ridingDragon && fighter.isSkillReady('motorbike') && fighter.state === 'RUN' && all.some(o => o !== fighter && !o.dead && !Registry.isFriendly(fighter, o)) && Math.random() < 0.024) {
          fighter.useSkillCost('motorbike');
          const dir = fighter.hip.x < W / 2 ? 1 : -1;
          d._moto = {
            x: fighter.hip.x, y: FLOOR - 34, dir,
            passesLeft: Math.random() < 0.5 ? 2 : 3,
            angle: 0, wheelieCd: 0.55, wheelieTimer: 0, hitCd: {},
          };
          fighter.facing = dir;
          playSFX('horn');
          spawnPopup(fighter.head.x, fighter.head.y - 34, '🏍️ LÊN XE PHÓNG LỢN!', '#fde047', 17);
          return true;
        }
        return false;
      }

      const m = d._moto;
      fighter.facing = m.dir;
      fighter.state = 'RUN';
      m.x += m.dir * 14.2;
      m.y = FLOOR - 34;
      if (Math.random() < 0.65) spawnParts(m.x - m.dir * 34, m.y + 12, '#cbd5e1', 1, 2.5, 12, 3.2);

      // Bốc đầu & kiểm tra 30% cắm đầu nổ
      if (m.wheelieTimer > 0) {
        m.wheelieTimer -= dt;
        m.angle = -0.52;
        if (m.wheelieTimer <= 0) m.angle = 0;
      } else {
        m.angle = 0;
        m.wheelieCd -= dt;
        if (m.wheelieCd <= 0) {
          m.wheelieCd = 0.85;
          if (Math.random() < 0.30) {
            // Cắm đầu xuống đất + nổ 25% toàn bộ cơ thể!
            d._moto = null;
            explodeAt(m.x, FLOOR - 10, fighter, 125, 22, 14, '#f97316', true);
            for (const p of Object.values(fighter.parts)) p.hp = Math.max(0, p.hp - p.max * 0.25);
            if (fighter.pixelTimer > 0) { fighter.pixelHp = Math.max(0, fighter.pixelHp - fighter.pixelMax * 0.25); fighter.hp = Math.max(0, Math.round(fighter.pixelHp)); }
            else fighter.hp = Math.max(0, Math.round(fighter.totalHp()));
            for (const n of fighter.nodes) addV(n, m.dir * 10, -13);
            fighter.stun = Math.max(fighter.stun, 0.8);
            spawnPopup(fighter.head.x, fighter.head.y - 36, '💥 BỐC ĐẦU CẮM ĐẤT (-25% ALL)!', '#ef4444', 17);
            checkDeathOrAnime(fighter, true);
            return true;
          }
          m.wheelieTimer = 0.42;
          spawnPopup(fighter.head.x, fighter.head.y - 28, 'BỐC ĐẦU!', '#fbbf24', 14);
        }
      }

      // Đâm trúng kẻ địch (100% Crit)
      for (const k in m.hitCd) m.hitCd[k] = Math.max(0, m.hitCd[k] - dt);
      for (const o of all) {
        if (o === fighter || o.dead || Registry.isFriendly(fighter, o)) continue;
        if ((m.hitCd[o.id] || 0) <= 0 && dist(m.x + m.dir * 38, m.y - 16, o.chest.x, o.chest.y) < 62 * o.scale) {
          m.hitCd[o.id] = 0.48;
          if (dealDamage(fighter, o, fighter.stat('damage') * 1.45, o.chest.x, o.chest.y, m.dir * 18, -11, true, 'slashCrit', 'PHÓNG LỢN CRIT!', 'torso', true, true, false, true) && !o.dead && !isGodLike(o)) { o.bleedTimer = Math.max(o.bleedTimer, 3.0); o.bleedOwner = fighter; }
        }
      }
      for (const pt of Registry.getActivePets()) {
        if (pt.owner !== fighter && !Registry.isFriendly(fighter, pt.owner) && !pt.dead && (m.hitCd['p' + pt.id] || 0) <= 0 && dist(m.x + m.dir * 38, m.y - 16, pt.x, pt.y) < 70) {
          m.hitCd['p' + pt.id] = 0.48;
          if (typeof pt.takeDamage === 'function') pt.takeDamage(fighter.stat('damage') * 1.6, fighter, pt.x, pt.y, true);
        }
      }

      // Quay đầu ở 2 biên
      if ((m.dir === 1 && m.x >= WALL_R - 70) || (m.dir === -1 && m.x <= WALL_L + 70) || (isVoidMap && !hasSolidFloorAt(m.x + m.dir * 45))) {
        m.passesLeft--;
        if (m.passesLeft <= 0) {
          d._moto = null;
          for (const n of fighter.nodes) addV(n, 0, -7);
          spawnPopup(fighter.head.x, fighter.head.y - 26, 'XUỐNG XE!', '#bae6fd', 13);
        } else {
          m.dir = -m.dir;
          playSFX('horn');
          spawnParts(m.x, m.y + 14, '#fde047', 10, 6, 16, 3);
        }
      }
      return true;
    },
    onApplyRagdoll(fighter) {
      const m = fighter.pluginData._moto;
      if (!m || fighter.dead) return false;
      const s = fighter.scale, f = m.dir;
      for (const n of fighter.nodes) { n.ox = n.x; n.oy = n.y; }
      pullW(fighter.hip, m.x - f * 8 * s, m.y - 26 * s, 0.55, 0.35);
      pullRel(fighter.chest, fighter.hip, m.x + f * 8 * s, m.y - 58 * s, 0.38, 0.3, 0.4);
      pullRel(fighter.head, fighter.chest, fighter.chest.x + f * 4 * s, fighter.chest.y - 20 * s, 0.36, 0.3, 0.35);
      pullRel(fighter.lHand, fighter.chest, m.x + f * 22 * s, m.y - 44 * s, 0.35, 0.25, 0.2);
      pullRel(fighter.rHand, fighter.chest, m.x + f * 30 * s, m.y - 4 * s, 0.35, 0.25, 0.2);
      pullRel(fighter.lFoot, fighter.hip, m.x - f * 8 * s, m.y - 2 * s, 0.32, 0.25, 0.2);
      pullRel(fighter.rFoot, fighter.hip, m.x + f * 8 * s, m.y - 2 * s, 0.32, 0.25, 0.2);
      return true;
    },
    onDrawFighter(ctx, f) {
      const m = f.pluginData._moto;
      if (!m || f.dead) return;
      ctx.save();
      ctx.translate(m.x, m.y);
      ctx.scale(1.45, 1.45);
      if (m.dir === -1) ctx.scale(-1, 1);
      ctx.rotate(m.angle);

      // 2 bánh xe
      for (const wx of [-24, 24]) {
        ctx.fillStyle = '#090d16';
        ctx.strokeStyle = '#94a3b8';
        ctx.lineWidth = 3;
        ctx.beginPath(); ctx.arc(wx, 11, 13, 0, 6.283); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#e2e8f0';
        ctx.beginPath(); ctx.arc(wx, 11, 4.5, 0, 6.283); ctx.fill();
      }
      // Khung xe & đầu đèn
      ctx.strokeStyle = '#ef4444'; ctx.lineWidth = 5; ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-26, 2); ctx.lineTo(-8, -12); ctx.lineTo(14, -10); ctx.lineTo(24, 11);
      ctx.moveTo(10, -22); ctx.lineTo(24, 11);
      ctx.stroke();
      ctx.fillStyle = '#dc2626';
      ctx.beginPath(); ctx.roundRect(-14, -18, 28, 12, 5); ctx.fill();
      ctx.fillStyle = '#fef08a';
      ctx.beginPath(); ctx.arc(21, -13, 4.5, 0, 6.283); ctx.fill();

      // Cây phóng lợn chĩa thẳng phía trước
      ctx.strokeStyle = '#475569'; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.moveTo(10, -34); ctx.lineTo(68, -34); ctx.stroke();
      ctx.fillStyle = '#f8fafc'; ctx.strokeStyle = '#0f172a'; ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.moveTo(68, -37); ctx.lineTo(96, -35); ctx.lineTo(86, -26); ctx.lineTo(68, -28); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.restore();
    },
  });
})();