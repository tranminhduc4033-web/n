'use strict';

// ================================================================
// SKILL PACK: HỘI TỰ HỦY (Điểm âm để bù ngân sách Leo Tháp)
// ================================================================
(() => {
  // 1. Hắt Xì Bay Ngược (-15đ)
  Registry.registerSkill({
    id: 'sneeze',
    name: 'Hắt Xì Bay Ngược (-15đ)',
    cat: 'basic',
    group: 'weird',
    mp: 0,
    cd: 999,
    passive: true,
    getPowerScore(cfg) { return cfg.skills.includes('sneeze') ? -15 : 0; },
    onInitFighter(f) { f.pluginData._sneezeCd = rand(4.0, 7.5); },
    onCalcStat(f, key, val) {
      return key === 'accuracy' ? Math.max(5, val * 0.85) : val;
    },
    onUpdatePassive(f, all, dt) {
      if (koTimer > 0 || winnerText !== '') return;
      if (!f.skills.has('sneeze') || f.dead || f.stun > 0 || f.absoluteStunTimer > 0 || f.freezeTimer > 0) return;
      const d = f.pluginData;
      d._sneezeCd -= dt;
      if (d._sneezeCd <= 0) {
        d._sneezeCd = rand(5.5, 9.0);
        f.stun = Math.max(f.stun, 0.35);
        for (const n of f.nodes) addV(n, -f.facing * 12, -5.5);
        spawnParts(f.head.x + f.facing * 10, f.head.y + 3, '#bae6fd', 8, 7, 16, 3);
        playSFX('spit');
        spawnPopup(f.head.x, f.head.y - 28, '🤧 HẮT XÌ!', '#bae6fd', 14);
      }
    },
    getHUDTags(f) { return f.skills.has('sneeze') ? ' 🤧' : ''; },
  });

  // 2. Tay Bơ Tuột Đồ (-20đ)
  Registry.registerSkill({
    id: 'butterHands',
    name: 'Tay Bơ Tuột Đồ (-20đ)',
    cat: 'basic',
    group: 'weird',
    mp: 0,
    cd: 999,
    passive: true,
    getPowerScore(cfg) { return cfg.skills.includes('butterHands') ? -20 : 0; },
    onAttackSwing(f) {
      if (!f.skills.has('butterHands') || f.dead || f.absoluteStunTimer > 0) return;
      if (f.weaponId !== 'none') {
        if (Math.random() < 0.28) {
          const wid = f.weaponId;
          f.weaponId = 'none';
          f.weaponUpgraded = false;
          f.divineShieldActive = false;
          droppedWeapons.push({
            id: wid, x: f.rHand.x, y: f.rHand.y,
            vx: f.facing * rand(6, 11), vy: -8, rot: 0, vrot: 0.35, pickupCd: 1.5, grounded: false,
          });
          playSFX('slipper');
          spawnPopup(f.rHand.x, f.rHand.y - 24, '🧈 TUỘT VŨ KHÍ!', '#fde047', 14);
        }
      } else if (Math.random() < 0.18) {
        dealDamage(f, f, Math.max(4, f.stat('damage') * 0.35), f.head.x, f.head.y, -f.facing * 5, -2, false, 'slap', 'TỰ VẢ!', 'head', true);
      }
    },
    getHUDTags(f) { return f.skills.has('butterHands') ? ' 🧈' : ''; },
  });

  // 3. Rối Loạn Tiền Đình (-20đ)
  Registry.registerSkill({
    id: 'vertigo',
    name: 'Rối Loạn Tiền Đình (-20đ)',
    cat: 'basic',
    group: 'weird',
    mp: 0,
    cd: 999,
    passive: true,
    getPowerScore(cfg) { return cfg.skills.includes('vertigo') ? -20: 0; },
    onInitFighter(f) {
      f.pluginData._vertFacing = f.facing;
      f.pluginData._vertGround = true;
      f.pluginData._vertCd = 1.5;
    },
    onCalcStat(f, key, val) {
      if (key === 'accuracy') return Math.max(5, val * 0.80);
      if (key === 'speed') return Math.max(0.2, val * 0.85);
      return val;
    },
    onUpdatePassive(f, all, dt) {
      if (koTimer > 0 || winnerText !== '') return;
      if (!f.skills.has('vertigo') || f.dead) return;
      const d = f.pluginData;
      d._vertCd = Math.max(0, (d._vertCd || 0) - dt);
      const gr = f.isGrounded();
      const flipped = d._vertFacing !== undefined && d._vertFacing !== f.facing;
      const landed = d._vertGround === false && gr;
      d._vertFacing = f.facing;
      d._vertGround = gr;
      if ((flipped || landed) && d._vertCd <= 0 && f.stun <= 0 && f.absoluteStunTimer <= 0) {
        d._vertCd = 2.0;
        f.stun = Math.max(f.stun, 0.28);
        addV(f.head, rand(-5, 5), 3);
        spawnPopup(f.head.x, f.head.y - 26, '😵 CHÓNG MẶT!', '#c084fc', 13);
      }
    },
    getHUDTags(f) { return f.skills.has('vertigo') ? ' 😵' : ''; },
  });

  // 4. Đầu Bóng Bay (-30đ)
  Registry.registerSkill({
    id: 'balloonHead',
    name: 'Đầu Bóng Bay (-30đ)',
    cat: 'basic',
    group: 'weird',
    mp: 0,
    cd: 999,
    passive: true,
    getPowerScore(cfg) { return cfg.skills.includes('balloonHead') ? -30 : 0; },
    onIncomingDamage(atk, def, ctx) {
      if (!def || !def.skills || !def.skills.has('balloonHead') || ctx.isDot) return false;
      if (ctx.phase === 'pre') {
        ctx.kbx *= 1.65;
        ctx.kby = Math.min(ctx.kby - 4, ctx.kby * 1.65);
      } else if (ctx.phase === 'scale') {
        const part = ctx.forcedPart || guessHitPart(def, ctx.ix, ctx.iy);
        if (part === 'head') {
          ctx.dmg *= 1.6;
          spawnPopup(def.head.x, def.head.y - 26, '🎈 ĐẦU TO ×1.6!', '#fb7185', 13);
        }
      }
      return false;
    },
    onDrawFighter(ctx, f) {
      if (!f.skills.has('balloonHead') || f.dead || f.voidDead || f.pixelTimer > 0) return;
      if (f.eatenParts && f.eatenParts.head) return;
      ctx.save();
      ctx.fillStyle = 'rgba(251,113,133,.26)';
      ctx.strokeStyle = '#fda4af';
      ctx.lineWidth = 2 * f.scale;
      ctx.beginPath();
      ctx.arc(f.head.x, f.head.y - 4 * f.scale, f.head.r * 1.58, 0, 6.283);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    },
    getHUDTags(f) { return f.skills.has('balloonHead') ? ' 🎈' : ''; },
  });

  // 5. Đeo Bom Xịt (-35đ)
  Registry.registerSkill({
    id: 'fragileBack',
    name: 'Đeo Bom Xịt (-35đ)',
    cat: 'basic',
    group: 'weird',
    mp: 0,
    cd: 999,
    passive: true,
    getPowerScore(cfg) { return cfg.skills.includes('fragileBack') ? -35 : 0; },
    onInitFighter(f) { f.pluginData._selfBombTimer = 9.0; },
    onUpdatePassive(f, all, dt) {
      if (koTimer > 0 || winnerText !== '') return;
      if (!f.skills.has('fragileBack') || f.dead) return;
      const d = f.pluginData;
      d._selfBombTimer -= dt;
      if (d._selfBombTimer <= 0) {
        d._selfBombTimer = 9.0;
        const loss = Math.max(4, f.hp * 0.12);
        const maxTot = Math.max(1, f.totalMaxHp());
        for (const p of Object.values(f.parts)) p.hp = Math.max(0, p.hp - loss * (p.max / maxTot));
        if (f.pixelTimer > 0) { f.pixelHp = Math.max(0, f.pixelHp - loss); f.hp = Math.max(0, Math.round(f.pixelHp)); }
        else f.hp = Math.max(0, Math.round(f.totalHp()));
        for (const n of f.nodes) addV(n, rand(-10, 10), -11);
        f.stun = Math.max(f.stun, 0.5);
        spawnRing(f.chest.x, f.chest.y, '#ef4444', 110, 8);
        spawnParts(f.chest.x, f.chest.y, '#f97316', 20, 11, 24, 4);
        playSFX('explode');
        shake = Math.max(shake, 12);
        spawnPopup(f.head.x, f.head.y - 30, '💣 BÙM TỰ BÓP!', '#ef4444', 16);
        for (const o of all) {
          if (o === f || o.dead || Registry.isFriendly(f, o)) continue;
          if (dist(f.chest.x, f.chest.y, o.chest.x, o.chest.y) < 95) {
            dealDamage(f, o, 10, o.chest.x, o.chest.y, Math.sign(o.hip.x - f.hip.x) * 8, -4, false, 'hit', null, 'torso', false);
          }
        }
        checkDeathOrAnime(f);
      }
    },
    onDrawFighter(ctx, f) {
      if (!f.skills.has('fragileBack') || f.dead || f.voidDead || f.pixelTimer > 0) return;
      const t = Math.max(0, f.pluginData._selfBombTimer || 0);
      const bx = f.chest.x - f.facing * 12 * f.scale, by = f.chest.y + 4 * f.scale;
      ctx.save();
      ctx.fillStyle = '#0f172a';
      ctx.strokeStyle = Math.floor(t * (t < 3 ? 10 : 3)) % 2 ? '#ef4444' : '#fde047';
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(bx, by, 8 * f.scale, 0, 6.283); ctx.fill(); ctx.stroke();
      ctx.font = '900 10px monospace'; ctx.textAlign = 'center'; ctx.fillStyle = '#fca5a5';
      ctx.fillText(Math.ceil(t), bx, by - 11 * f.scale);
      ctx.restore();
    },
    getHUDTags(f) { return f.skills.has('fragileBack') ? ' 💣' : ''; },
  });

  // 6. Bệnh Ngủ Gật (-20đ) — Không dùng sleepTimer gốc để tránh tự hồi +50% HP
  Registry.registerSkill({
    id: 'narcolepsy',
    name: 'Bệnh Ngủ Gật (-20đ)',
    cat: 'basic',
    group: 'weird',
    mp: 0,
    cd: 999,
    passive: true,
    getPowerScore(cfg) { return cfg.skills.includes('narcolepsy') ? -20 : 0; },
    onInitFighter(f) {
      f.pluginData._narcoSleep = 0;
      f.pluginData._narcoCd = rand(6.0, 10.0);
    },
    onUpdatePassive(f, all, dt) {
      if (koTimer > 0 || winnerText !== '') return;
      if (!f.skills.has('narcolepsy') || f.dead) return;
      const d = f.pluginData;
      if ((d._narcoSleep || 0) > 0) {
        d._narcoSleep -= dt;
        if (Math.random() < 0.08) spawnPopup(f.head.x + 10, f.head.y - 20, 'Zzz', '#94a3b8', 13);
        return;
      }
      d._narcoCd -= dt;
      if (d._narcoCd <= 0 && f.stun <= 0 && f.absoluteStunTimer <= 0) {
        d._narcoCd = rand(9.0, 14.0);
        d._narcoSleep = 1.75;
        spawnPopup(f.head.x, f.head.y - 28, '😴 NGỦ GỤC...', '#cbd5e1', 14);
      }
    },
    onUpdateAI(f) {
      if (koTimer > 0 || winnerText !== '') return false;
      if (!f.skills.has('narcolepsy') || f.dead) return false;
      if ((f.pluginData._narcoSleep || 0) > 0) {
        f.commitMode = 'HOLD';
        return true;
      }
      return false;
    },
    onApplyRagdoll(f) {
      if (koTimer > 0 || winnerText !== '') return false;
      if (!f.skills.has('narcolepsy') || f.dead || (f.pluginData._narcoSleep || 0) <= 0) return false;
      const s = f.scale, sy = Math.min(FLOOR, getSurf(f.hip.x, f.hip.y));
      pullW(f.hip, f.hip.x, sy - 10 * s, 0.16, 0.25);
      pullW(f.chest, f.hip.x - f.facing * 30 * s, sy - 10 * s, 0.16, 0.25);
      pullW(f.head, f.chest.x - f.facing * 18 * s, sy - 12 * s, 0.16, 0.25);
      return true;
    },
    onIncomingDamage(atk, def, ctx) {
      if (ctx.phase === 'scale' && def && def.skills && def.skills.has('narcolepsy') && (def.pluginData._narcoSleep || 0) > 0 && !ctx.isDot) {
        def.pluginData._narcoSleep = 0;
        ctx.dmg *= 1.35;
        spawnPopup(def.head.x, def.head.y - 26, 'GIẬT MÌNH ×1.35!', '#fb7185', 14);
      }
      return false;
    },
    getHUDTags(f) { return f.skills.has('narcolepsy') ? ' 😴' : ''; },
  });

  // 7. Xương Thủy Tinh (-100đ)
  Registry.registerSkill({
    id: 'brittleBones',
    name: 'Xương Thủy Tinh (-100đ)',
    cat: 'basic',
    group: 'weird',
    mp: 0,
    cd: 999,
    passive: true,
    getPowerScore(cfg) { return cfg.skills.includes('brittleBones') ? -100 : 0; },
    onCalcStat(f, key, val) {
      if (key === 'defense') return val * 0.65;
      if (key === 'kbResist') return Math.max(0, val - 20);
      return val;
    },
    onIncomingDamage(atk, def, ctx) {
      if (ctx.phase === 'scale' && def && def.skills && def.skills.has('brittleBones') && !ctx.isDot) {
        ctx.dmg *= 1.25;
      }
      return false;
    },
    onHit(atk, def, dmg, info) {
      if (!def || !def.skills || !def.skills.has('brittleBones') || def.dead || info.isDot) return;
      const pk = info.partKey;
      if (['lArm', 'rArm', 'lLeg', 'rLeg'].includes(pk) && !def.parts[pk].broken && dmg >= def.parts[pk].max * 0.20) {
        def.parts[pk].hp = 0;
        def.parts[pk].broken = true;
        def.hp = Math.max(0, Math.round(def.totalHp()));
        playSFX('shatter');
        spawnPopup(def.head.x, def.head.y - 30, `🦴 GÃY ${PART_LABELS[pk].toUpperCase()}!`, '#e2e8f0', 14);
      }
    },
    getHUDTags(f) { return f.skills.has('brittleBones') ? ' 🦴' : ''; },
  });

  // 8. Giao Ước Huyết Tế (-150đ)
  Registry.registerSkill({
    id: 'selfBleed',
    name: 'Giao Ước Huyết Tế (-150đ)',
    cat: 'basic',
    group: 'weird',
    mp: 0,
    cd: 999,
    passive: true,
    getPowerScore(cfg) { return cfg.skills.includes('selfBleed') ? -150 : 0; },
    onInitFighter(f) { f.pluginData._sbTick = 0.5; },
    onUpdatePassive(f, all, dt) {
      if (koTimer > 0 || winnerText !== '') return;
      if (!f.skills.has('selfBleed') || f.dead) return;
      const d = f.pluginData;
      d._sbTick -= dt;
      if (d._sbTick <= 0) {
        d._sbTick = 0.5;
        const loss = Math.max(1, f.totalMaxHp() * 0.0125); // 2.5% MaxHP/giây
        const maxTot = Math.max(1, f.totalMaxHp());
        if (f.pixelTimer > 0) {
          f.pixelHp = Math.max(0, f.pixelHp - loss);
          f.hp = Math.max(0, Math.round(f.pixelHp));
        } else {
          for (const p of Object.values(f.parts)) p.hp = Math.max(0, p.hp - loss * (p.max / maxTot));
          f.hp = Math.max(0, Math.round(f.totalHp()));
        }
        spawnParts(f.chest.x, f.chest.y, '#dc2626', 3, 3, 14, 2.5);
        spawnDmg(f.chest.x, f.chest.y - 12, loss, '#ef4444', false);
        checkDeathOrAnime(f);
      }
    },
    getHUDTags(f) { return f.skills.has('selfBleed') ? ' 🩸' : ''; },
  });
})();