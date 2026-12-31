'use strict';

(() => {
  function transformToWolf(f) {
    const d = f.pluginData;
    if (d._msTransformed || f.dead) return;
    d._msTransformed = true;
    f.weaponId = 'none';
    f.weaponUpgraded = false;
    f.divineShieldActive = false;
    f.scale = f.calcScale();
    f.updateBoneLens();
    f.stun = 0;
    flashAlpha = Math.max(flashAlpha, 0.35);
    shake = Math.max(shake, 16);
    playSFX('howl');
    spawnRing(f.hip.x, f.hip.y, '#94a3b8', 190, 10);
    spawnPopup(f.head.x, f.head.y - 38, '🌕 TRĂNG TRÒN — MA SÓI!', '#e2e8f0', 21);
  }

  Registry.registerSkill({
    id: 'maSoi',
    name: 'Ma Sói',
    cat: 'evolution',
    group: 'transform',
    mp: 0,
    cd: 999,
    passive: true,
    onInitFighter(f) {
      if (f.skills.has('werewolf')) f.werewolfUsed = true;
      f.pluginData._msTransformed = false;
      f.pluginData._msDelay = 2.5;
      f.pluginData._msPounceCd = 1.6;
      f.pluginData._msHowlCd = 4.5;
      f.pluginData._msMaulCd = 2.2;
      f.pluginData._msMaulTimer = 0;
      f.pluginData._msMaulTick = 0;
      f.pluginData._msMaulTarget = null;
      f.pluginData._msFrenzy = 0;
    },
    canPickupWeapon(f) {
      return !(f.pluginData && f.pluginData._msTransformed);
    },
    onCalcScale(f, sc) {
      return (f && f.pluginData && f.pluginData._msTransformed) ? sc * 1.28 : sc;
    },
    onCalcStat(f, key, val) {
      if (!f || !f.pluginData || !f.pluginData._msTransformed) return val;
      const frenzy = (f.pluginData._msFrenzy || 0) > 0;
      if (key === 'damage') return val * (frenzy ? 2.35 : 1.90);
      if (key === 'speed') {
        const hunt = worldFlags.bleedCount > (f.bleedTimer > 0 && !f.dead ? 1 : 0) ? 1.35 : 1.0;
        return val * 1.55 * hunt;
      }
      if (key === 'attackSpeed') return val * (frenzy ? 2.15 : 1.75);
      if (key === 'critRate') return Math.min(100, val + 25);
      if (key === 'critDamage') return val + 40;
      if (key === 'kbResist') return Math.min(99, val + 35);
      if (key === 'tenacity') return Math.min(99, val + 30);
      return val;
    },
    onAttackSwing(f) {
      if (!f.skills.has('maSoi') || !f.pluginData._msTransformed || f.dead) return;
      if (f.attackType !== 'wolfClaw') {
        f.attackType = 'wolfClaw';
        f.attackDur = Math.max(0.055, 0.24 / Math.max(0.35, f.stat('attackSpeed')));
        f.stateTimer = f.attackDur;
      }
    },
    onUpdatePassive(f, all, dt) {
      if (!f.skills.has('maSoi') || f.dead) return;
      const d = f.pluginData;
      if (!d._msTransformed) {
        d._msDelay -= dt;
        if (d._msDelay <= 0 || f.hp < f.totalMaxHp() * 0.95) {
          transformToWolf(f);
        }
        return;
      }

      d._msFrenzy = Math.max(0, (d._msFrenzy || 0) - dt);
      d._msPounceCd = Math.max(0, (d._msPounceCd || 0) - dt);
      d._msHowlCd = Math.max(0, (d._msHowlCd || 0) - dt);
      d._msMaulCd = Math.max(0, (d._msMaulCd || 0) - dt);

      // Nếu dính Đạn Bạc -> ngắt ngay trạng thái Vồ Cắn Xé
      if ((d._silverParalyze || 0) > 0) {
        d._msMaulTimer = 0;
        d._msMaulTarget = null;
        return;
      }

      // Hồi 2% MaxHP/giây dưới ánh trăng (bị ngắt nếu dính Bỏng Bạc)
      if ((d._silverBurnTimer || 0) <= 0) {
        f.healHp(f.totalMaxHp() * 0.02 * dt, false);
      }

      if (f.stun > 0 || f.absoluteStunTimer > 0 || (d._msMaulTimer || 0) > 0) return;

      const opp = f.pickTarget(all);
      if (!opp || opp.dead) return;
      const dOpp = dist(f.hip.x, f.hip.y, opp.hip.x, opp.hip.y);

      // Gầm Trăng Máu (7.5s CD) -> làm khựng địch quanh 260px + Cuồng Huyết 4s
      if (d._msHowlCd <= 0 && dOpp < 300) {
        d._msHowlCd = 7.5;
        d._msFrenzy = 4.0;
        playSFX('howl');
        shake = Math.max(shake, 10);
        spawnRing(f.head.x, f.head.y, '#ef4444', 240, 8);
        spawnPopup(f.head.x, f.head.y - 36, '🐺 CUỒNG HUYẾT (×2.15 TỐC)!', '#fca5a5', 17);
        for (const o of all) {
          if (o === f || o.dead || Registry.isFriendly(f, o) || isGodLike(o) || Registry.isMinorStunImmune(o)) continue;
          if (dist(f.hip.x, f.hip.y, o.hip.x, o.hip.y) < 260) {
            o.stun = Math.max(o.stun, 0.55);
            const dir = Math.sign(o.hip.x - f.hip.x) || f.facing;
            for (const n of o.nodes) addV(n, dir * 8, -4);
          }
        }
      }

      // Vồ Cắn Xé tầm gần (khi áp sát < 115*scale)
      if (d._msMaulCd <= 0 && dOpp < 115 * f.scale && !opp.isDragonProxy && !opp.beingTkBy && !opp.inCocoon && !opp.inIronMaiden) {
        d._msMaulCd = 3.8;
        d._msMaulTarget = opp;
        d._msMaulTimer = 1.05;
        d._msMaulTick = 0.04;
        playSFX('howl');
        spawnPopup(opp.head.x, opp.head.y - 28, '🐺 VỒ CẮN XÉ!', '#ef4444', 17);
        return;
      }

      // Phóng lao tầm trung (130..360px) rút ngắn khoảng cách cực nhanh
      if (d._msPounceCd <= 0 && dOpp > 130 && dOpp < 360 && f.isGrounded() && !isGravityRoom) {
        d._msPounceCd = 3.4;
        const dx = opp.hip.x - f.hip.x, dy = opp.hip.y - f.hip.y;
        f.facing = dx >= 0 ? 1 : -1;
        for (const n of f.nodes) addV(n, f.facing * 17, clamp(dy * 0.05 - 9, -15, -5));
        f.pushAfterimage(0.35);
        f.startAttack('wolfClaw');
        spawnPopup(f.head.x, f.head.y - 28, 'PHÓNG VỒ!', '#fca5a5', 14);
      }
    },
    onUpdateAI(f, all, dt) {
      if (!f.skills.has('maSoi') || !f.pluginData._msTransformed || f.dead) return false;
      const d = f.pluginData;
      if ((d._msMaulTimer || 0) <= 0) return false; // Cho AI bình thường chạy mượt mà!

      d._msMaulTimer -= dt;
      d._msMaulTick -= dt;
      f.phase += dt * 12;
      f.cooldown = 0.2;
      const t = d._msMaulTarget;

      if (!t || t.dead || d._msMaulTimer <= 0 || f.stun > 0 || (d._silverParalyze || 0) > 0) {
        if (t && !t.dead) {
          const dir = Math.sign(t.hip.x - f.hip.x) || f.facing;
          for (const n of t.nodes) addV(n, dir * 15, -6);
        }
        d._msMaulTarget = null;
        d._msMaulTimer = 0;
        f.state = 'RUN';
        return false;
      }

      const shakeX = Math.sin(simTime * 34) * 16;
      f.facing = t.hip.x >= f.hip.x ? 1 : -1;
      pullW(f.hip, t.chest.x - f.facing * 18 * f.scale, t.chest.y - 4, 0.40, 0.2);
      pullW(f.head, t.chest.x + shakeX * 0.5, t.chest.y - 10, 0.45, 0.2);
      pullW(t.chest, t.chest.x - shakeX * 0.4, t.chest.y, 0.25, 0.2);
      if (!isGodLike(t)) t.stun = Math.max(t.stun, 0.25);

      if (d._msMaulTick <= 0) {
        d._msMaulTick = 0.20;
        if (dealDamage(f, t, f.stat('damage') * 0.72, t.chest.x, t.chest.y, shakeX * 0.25, -2, false, 'slashCrit', 'CẮN XÉ!', 'torso', true, true) && !t.dead && !isGodLike(t)) {
          t.bleedTimer = Math.max(t.bleedTimer, 5.0);
          t.bleedOwner = f;
        }
      }
      return true;
    },
    onApplyRagdoll(f) {
      if (!f.skills.has('maSoi') || !f.pluginData._msTransformed || f.dead) return false;
      const d = f.pluginData;
      if ((d._msMaulTimer || 0) > 0 && d._msMaulTarget && !d._msMaulTarget.dead) {
        const t = d._msMaulTarget, s = f.scale;
        const sx = Math.sin(simTime * 34) * 14;
        pullRel(f.chest, f.hip, t.chest.x - f.facing * 6 * s, t.chest.y - 10 * s, 0.38, 0.24, 0.3);
        pullRel(f.head, f.chest, t.chest.x + sx * 0.4, t.chest.y - 8 * s, 0.42, 0.24, 0.25);
        pullRel(f.lHand, f.chest, t.chest.x + sx, t.chest.y + 4 * s, 0.4, 0.22, 0.2);
        pullRel(f.rHand, f.chest, t.chest.x - sx, t.chest.y - 4 * s, 0.4, 0.22, 0.2);
        return true;
      }
      return false;
    },
    onIncomingDamage(atk, def, ctx) {
      if (ctx.phase === 'pre' && atk && atk.pluginData && atk.pluginData._msTransformed && def && def.bleedTimer > 0 && !ctx.isDot) {
        ctx.rawDmg *= 1.35;
      }
      return false;
    },
    onHit(atk, def, dmg, info) {
      if (!atk || !atk.pluginData || !atk.pluginData._msTransformed || !def || def.dead || info.isDot) return;
      if (!isGodLike(def)) {
        def.bleedTimer = Math.max(def.bleedTimer, 5.0);
        def.bleedOwner = atk;
      }
      // Hút 22% sát thương thành HP (nếu không bị Bỏng Bạc)
      if ((atk.pluginData._silverBurnTimer || 0) <= 0) {
        atk.healHp(dmg * 0.22, false);
      }
    },
    onDrawWorld(ctx) {
      if (!fighters.some(f => !f.dead && f.pluginData && f.pluginData._msTransformed)) return;
      ctx.save();
      const mx = WALL_R - 110, my = CEIL + 90;
      const g = ctx.createRadialGradient(mx, my, 12, mx, my, 76);
      g.addColorStop(0, 'rgba(248,250,252,.85)');
      g.addColorStop(0.45, 'rgba(203,213,225,.42)');
      g.addColorStop(1, 'rgba(203,213,225,0)');
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.arc(mx, my, 76, 0, 6.283); ctx.fill();
      ctx.fillStyle = '#f8fafc';
      ctx.beginPath(); ctx.arc(mx, my, 32, 0, 6.283); ctx.fill();
      ctx.fillStyle = 'rgba(148,163,184,.25)';
      ctx.beginPath(); ctx.arc(mx - 9, my - 6, 7, 0, 6.283); ctx.arc(mx + 10, my + 8, 5, 0, 6.283); ctx.fill();
      ctx.restore();
    },
    onDrawFighter(ctx, f) {
      if (!f.dead && f.isInvisible && f.isInvisible()) ctx.globalAlpha *= 0.14;
      if (!f.pluginData || !f.pluginData._msTransformed || f.voidDead || f.pixelTimer > 0) return;
      const s = f.scale, fl = f.facing, eaten = f.eatenParts || {};
      const furDark = f.hurtFlash > 0.25 ? '#ffffff' : '#18181b';
      const furMid = f.hurtFlash > 0.25 ? '#e2e8f0' : '#334155';
      const furSpike = '#64748b';

      // Hào quang Trăng Máu quanh Ma Sói
      if (!f.dead) {
        ctx.save();
        const r = (62 + Math.sin(simTime * 14) * 6) * s;
        const ag = ctx.createRadialGradient(f.chest.x, f.chest.y + 8 * s, 6, f.chest.x, f.chest.y + 8 * s, r);
        ag.addColorStop(0, 'rgba(220,38,38,.36)');
        ag.addColorStop(0.55, 'rgba(88,28,135,.22)');
        ag.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = ag;
        ctx.beginPath(); ctx.arc(f.chest.x, f.chest.y + 8 * s, r, 0, 6.283); ctx.fill();
        ctx.restore();
      }

      const drawFurSeg = (a, b, w) => {
        ctx.strokeStyle = furDark;
        ctx.lineWidth = Math.max(3, w * s);
        ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
        const dx = b.x - a.x, dy = b.y - a.y, l = Math.hypot(dx, dy) || 1;
        const nx = -dy / l, ny = dx / l;
        ctx.strokeStyle = furSpike;
        ctx.lineWidth = 2.2 * s;
        for (let t = 0.2; t <= 0.85; t += 0.22) {
          const px = a.x + dx * t, py = a.y + dy * t;
          ctx.beginPath();
          ctx.moveTo(px, py); ctx.lineTo(px + nx * 7 * s - (dx / l) * 3.5 * s, py + ny * 7 * s - (dy / l) * 3.5 * s);
          ctx.moveTo(px, py); ctx.lineTo(px - nx * 7 * s - (dx / l) * 3.5 * s, py - ny * 7 * s - (dy / l) * 3.5 * s);
          ctx.stroke();
        }
      };

      ctx.save();
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';

      // Đuôi sói thuôn nhọn rậm lông
      if (!eaten.torso) {
        const wag = Math.sin(simTime * 11) * 5 * s;
        ctx.fillStyle = furMid;
        ctx.strokeStyle = furDark;
        ctx.lineWidth = 2 * s;
        ctx.beginPath();
        ctx.moveTo(f.hip.x, f.hip.y - 3 * s);
        ctx.quadraticCurveTo(f.hip.x - fl * 24 * s, f.hip.y - 2 * s, f.hip.x - fl * 44 * s, f.hip.y - 22 * s + wag);
        ctx.quadraticCurveTo(f.hip.x - fl * 22 * s, f.hip.y + 10 * s, f.hip.x, f.hip.y + 5 * s);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }

      // Chi sau & Thân hình lông sói đen xám
      if (!eaten.lLeg) { drawFurSeg(f.hip, f.lKnee, 12); drawFurSeg(f.lKnee, f.lFoot, 10.5); }
      if (!eaten.lArm) { drawFurSeg(f.chest, f.lElbow, 11); drawFurSeg(f.lElbow, f.lHand, 10); }
      if (!eaten.torso) {
        drawFurSeg(f.hip, f.chest, 16);
        // Bờm lông ngực/vai
        ctx.fillStyle = furMid;
        ctx.beginPath();
        ctx.moveTo(f.chest.x - fl * 8 * s, f.chest.y - 4 * s);
        ctx.lineTo(f.chest.x + fl * 12 * s, f.chest.y - 2 * s);
        ctx.lineTo(f.chest.x + fl * 17 * s, f.chest.y + 10 * s);
        ctx.lineTo(f.chest.x - fl * 13 * s, f.chest.y + 12 * s);
        ctx.closePath();
        ctx.fill();
      }
      if (!eaten.rLeg) { drawFurSeg(f.hip, f.rKnee, 12.5); drawFurSeg(f.rKnee, f.rFoot, 11); }
      if (!eaten.rArm) { drawFurSeg(f.chest, f.rElbow, 11.5); drawFurSeg(f.rElbow, f.rHand, 10.5); }

      // Đầu Ma Sói Chúa + Tai nhọn 2 lớp + Mõm nanh + Mắt đỏ rực
      if (!eaten.head) {
        drawFurSeg(f.chest, f.head, 10.5);
        const ha = Math.atan2(f.head.y - f.chest.y, f.head.x - f.chest.x) + Math.PI / 2;
        ctx.save();
        ctx.translate(f.head.x, f.head.y);
        ctx.rotate(ha);
        ctx.fillStyle = furDark;
        ctx.beginPath(); ctx.arc(0, 0, f.head.r * 1.05, 0, 6.283); ctx.fill();

        // Tai nhọn 2 lớp
        for (const ox of [-5, 3]) {
          ctx.fillStyle = furDark; ctx.strokeStyle = furSpike; ctx.lineWidth = 1.5 * s;
          ctx.beginPath();
          ctx.moveTo(ox * s, -f.head.r * 0.65);
          ctx.lineTo((ox - fl * 5) * s, -f.head.r - 17 * s);
          ctx.lineTo((ox + 5) * s, -f.head.r * 0.5);
          ctx.closePath(); ctx.fill(); ctx.stroke();
          ctx.fillStyle = '#7f1d1d';
          ctx.beginPath();
          ctx.moveTo((ox + 0.5) * s, -f.head.r * 0.72);
          ctx.lineTo((ox - fl * 3.5) * s, -f.head.r - 11 * s);
          ctx.lineTo((ox + 3.5) * s, -f.head.r * 0.6);
          ctx.closePath(); ctx.fill();
        }

        // Mõm dài + Răng nanh trắng
        ctx.fillStyle = furMid;
        ctx.beginPath();
        ctx.moveTo(fl * 4 * s, -4 * s);
        ctx.lineTo(fl * (f.head.r + 14 * s), 1 * s);
        ctx.lineTo(fl * (f.head.r + 10 * s), 8 * s);
        ctx.lineTo(fl * 3 * s, 9 * s);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = '#ffffff';
        for (const fx of [4, 9]) {
          ctx.beginPath();
          ctx.moveTo(fl * (f.head.r + fx * s), 6 * s);
          ctx.lineTo(fl * (f.head.r + (fx + 2) * s), 12 * s);
          ctx.lineTo(fl * (f.head.r + (fx + 4) * s), 6 * s);
          ctx.fill();
        }

        // Băng đô đỏ & Mắt sói phát sáng
        ctx.strokeStyle = '#dc2626'; ctx.lineWidth = 3.2 * s;
        ctx.beginPath(); ctx.moveTo(-f.head.r * 0.9, -3 * s); ctx.lineTo(f.head.r * 0.9, -3 * s); ctx.stroke();
        if (!f.dead) {
          ctx.fillStyle = '#ef4444';
          setGlow(ctx, '#ef4444', 12);
          ctx.beginPath(); ctx.arc(fl * 6 * s, 0.5 * s, 3 * s, 0, 6.283); ctx.fill();
        }
        ctx.restore();
      }

      // Vuốt dài sắc lẹm màu bạc-đỏ ở cả tay và chân
      ctx.strokeStyle = '#f8fafc'; ctx.lineWidth = 2.4 * s;
      for (const [pk, e, h] of [['lArm', f.lElbow, f.lHand], ['rArm', f.rElbow, f.rHand]]) {
        if (eaten[pk]) continue;
        const a = Math.atan2(h.y - e.y, h.x - e.x);
        for (let c = -1; c <= 1; c++) {
          ctx.beginPath(); ctx.moveTo(h.x, h.y);
          ctx.lineTo(h.x + Math.cos(a + c * 0.28) * 16 * s, h.y + Math.sin(a + c * 0.28) * 16 * s);
          ctx.stroke();
        }
      }
      for (const [pk, ft] of [['lLeg', f.lFoot], ['rLeg', f.rFoot]]) {
        if (eaten[pk]) continue;
        for (let c = 0; c < 2; c++) {
          ctx.beginPath(); ctx.moveTo(ft.x, ft.y);
          ctx.lineTo(ft.x + fl * (10 + c * 2) * s, ft.y + (2 - c * 3) * s);
          ctx.stroke();
        }
      }
      ctx.restore();

      f.drawArmor(ctx);
    },
    getHUDTags(f) {
      return (f.pluginData && f.pluginData._msTransformed) ? ' 🐺🌕' : (f.skills.has('maSoi') ? ' 🌒' : '');
    },
  });
})();