'use strict';

(() => {
  const DEBUFF_TIMERS = [
    'burnTimer', 'bleedTimer', 'freezeTimer', 'shockTimer', 'confuseTimer',
    'cryTimer', 'sleepTimer', 'tiltTimer', 'spitBlindTimer', 'wetTimer',
    'auraFearTimer', 'auraDebuffTimer', 'sleepPenaltyTimer',
  ];

  function countSilver(f) {
    if (!f || !f.armor || f.pixelTimer > 0) return 0;
    let c = 0;
    for (const pk of PART_KEYS) {
      const ar = f.armor[pk];
      if (ar && ar.id === 'silverArmor' && ar.dur > 0 && ar.assembled) c++;
    }
    return c;
  }

  function isWolf(f) {
    return !!(f && (f.werewolfActive || (f.pluginData && f.pluginData._msTransformed)));
  }

  Registry.registerArmor({
    id: 'silverArmor',
    name: 'Giáp Bạc (Kháng Hiệu Ứng · Sói)',
    parts: PART_KEYS,
    dur: 18,
    dmgRed: 0.42,
    spdPen: 0.06,
    atkSpdPen: 0,
    color: '#cbd5e1',
    acc: '#f8fafc',
    isMinorStunImmune(fighter) {
      return countSilver(fighter) >= 6;
    },
    onUpdatePassive(fighter, all, dt) {
      if (fighter.dead) return;
      const cnt = countSilver(fighter);
      if (!cnt) return;

      if (cnt >= 6) {
        fighter.stun = 0;
        fighter.netTimer = 0;
        fighter.vineTimer = 0;
        fighter.webSnaredTimer = 0;
        for (const k of DEBUFF_TIMERS) fighter[k] = 0;
        for (const p of Object.values(fighter.parts)) p.paralyze = 0;

        // Phá ngay đòn Vồ Cắn Xé nếu Ma Sói/Người Sói dám đè lên người mặc Full Giáp Bạc
        for (const o of all) {
          if (o === fighter || o.dead || !isWolf(o)) continue;
          const maulingMe = o.wolfMaulTarget === fighter || (o.pluginData && o.pluginData._msMaulTarget === fighter);
          if (maulingMe) {
            o.wolfMaulTimer = 0; o.wolfMaulTarget = null;
            o.pluginData._msMaulTimer = 0; o.pluginData._msMaulTarget = null;
            o.pluginData._silverBurnTimer = 4.0;
            const dir = Math.sign(o.hip.x - fighter.hip.x) || 1;
            for (const n of o.nodes) addV(n, dir * 16, -7);
            o.stun = Math.max(o.stun, 0.7);
            spawnRing(fighter.chest.x, fighter.chest.y, '#f8fafc', 110, 7);
            spawnPopup(o.head.x, o.head.y - 28, '🥈 BỎNG GIÁP BẠC!', '#f8fafc', 15);
            playSFX('shatter');
          }
        }
      } else {
        const extraDecay = dt * (0.14 * cnt);
        if (fighter.stun > 0) fighter.stun = Math.max(0, fighter.stun - extraDecay);
        for (const k of DEBUFF_TIMERS) {
          if (fighter[k] > 0) fighter[k] = Math.max(0, fighter[k] - extraDecay);
        }
      }
    },
    onIncomingDamage(atk, def, ctx) {
      if (ctx.phase !== 'scale' || !def || ctx.isDot) return false;
      const cnt = countSilver(def);
      if (cnt > 0 && isWolf(atk)) {
        // Mỗi mảnh giảm 14% dame từ Ma Sói (Full 6 mảnh = giảm 84%)
        ctx.dmg *= Math.max(0.16, 1 - cnt * 0.14);
        if (ctx.isMeleeBody && !atk.dead) {
          atk.pluginData._silverBurnTimer = Math.max(atk.pluginData._silverBurnTimer || 0, 4.0);
          const refDmg = Math.max(4, atk.totalMaxHp() * (0.008 * cnt));
          dealDamage(def, atk, refDmg, atk.chest.x, atk.chest.y, 0, -2, false, 'shatter', cnt >= 6 ? '🥈 BỎNG BẠC!' : null, 'torso', false, false, true, false, false, true);
        }
      }
      return false;
    },
    onDrawFighter(ctx, f) {
      if (f.voidDead || f.pixelTimer > 0) return;
      const cnt = countSilver(f);
      if (!cnt) return;
      const s = f.scale;
      if (f.armor.torso.id === 'silverArmor' && f.armor.torso.dur > 0 && f.armor.torso.assembled) {
        const tx = (f.hip.x + f.chest.x) * 0.5, ty = (f.hip.y + f.chest.y) * 0.5;
        ctx.save();
        ctx.strokeStyle = '#ffffff';
        setGlow(ctx, '#e2e8f0', cnt >= 6 ? 12 : 5);
        ctx.lineWidth = 1.8 * s;
        ctx.beginPath();
        ctx.moveTo(tx, ty - 7 * s); ctx.lineTo(tx, ty + 7 * s);
        ctx.moveTo(tx - 5 * s, ty - 2 * s); ctx.lineTo(tx + 5 * s, ty - 2 * s);
        ctx.stroke();
        ctx.restore();
      }
    },
    getHUDTags(f) {
      return countSilver(f) >= 6 ? ' 🥈🛡️' : '';
    },
  });
})();