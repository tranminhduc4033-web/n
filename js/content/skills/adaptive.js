'use strict';

// ================================================================
// SKILL: THÍCH NGHI (Tăng chỉ số cộng dồn khi Bị đánh / Đỡ / Né / Đánh trúng)
// ================================================================
(() => {
  function ensureState(f) {
    const d = f.pluginData;
    if (!d._adState) {
      d._adState = {
        hurt: 0,
        block: 0,
        dodge: 0,
        hit: 0,
        origParts: {},
        origPixelMax: f.pixelMax || 0,
      };
      for (const pk of PART_KEYS) d._adState.origParts[pk] = f.parts[pk].max;
    }
    return d._adState;
  }

  function applyMaxHpScale(f, st) {
    const hpMult = 1 + st.hurt * 0.02;
    for (const pk of PART_KEYS) {
      const p = f.parts[pk];
      const orig = st.origParts[pk] || p.max;
      const newMax = Math.max(1, Math.round(orig * hpMult));
      const delta = newMax - p.max;
      if (delta > 0) {
        p.max = newMax;
        // Chỉ cộng thêm phần máu tối đa mới vào bộ phận chưa gãy
        if (!p.broken && p.hp > 0) p.hp = Math.min(p.max, p.hp + delta);
      }
    }
    if (f.pixelTimer > 0) {
      const origPx = st.origPixelMax || f.pixelMax || 10;
      const newPx = Math.max(10, Math.round(origPx * hpMult));
      const deltaPx = newPx - f.pixelMax;
      if (deltaPx > 0) {
        f.pixelMax = newPx;
        if (f.pixelHp > 0) f.pixelHp = Math.min(f.pixelMax, f.pixelHp + deltaPx);
      }
      f.hp = Math.max(0, Math.round(f.pixelHp));
    } else {
      f.hp = Math.max(0, Math.round(f.totalHp()));
    }
  }

  Registry.registerSkill({
    id: 'adaptive',
    name: 'Thích Nghi',
    cat: 'evolution',
    group: 'passive',
    mp: 0,
    cd: 999,
    passive: true,
    getPowerScore(cfg) {
      return cfg.skills.includes('adaptive') ? 6500 : 0;
    },
    onInitFighter(f) {
      f.pluginData._adState = null;
      ensureState(f);
    },
    onCalcStat(f, key, val) {
      const st = f && f.pluginData && f.pluginData._adState;
      if (!st) return val;

      // % cộng dồn dạng additive (an toàn, không nổ số lên Infinity)
      const h = st.hurt, b = st.block, dg = st.dodge, a = st.hit;
      switch (key) {
        case 'damage':      return val * (1 + a * 0.01);
        case 'speed':       return val * (1 + h * 0.01);
        case 'attackSpeed': return val * (1 + a * 0.005);
        case 'defense':     return val * (1 + h * 0.01 + b * 0.01);
        case 'hpRegen':     return val * (1 + h * 0.01);
        case 'mpRegen':     return val * (1 + b * 0.01);
        case 'kbResist':    return val * (1 + h * 0.005);
        case 'tenacity':    return val * (1 + h * 0.005);
        case 'accuracy':    return val * (1 + b * 0.01 + dg * 0.02 + a * 0.01);
        case 'dodgeRate':   return val * (1 + b * 0.005 + dg * 0.01);
        case 'cdr':         return val * (1 + b * 0.005 + dg * 0.005);
        case 'armorPen':    return val * (1 + a * 0.01);
        case 'critRate':    return val * (1 + a * 0.0025);
        case 'critDamage':  return val * (1 + a * 0.01);
        // attackRange mặc định có thể bằng 0 nên dùng nền 100px để vẫn tăng được
        case 'attackRange': {
          const pct = dg * 0.005 + a * 0.01;
          return pct > 0 ? val + Math.max(100, Math.abs(val)) * pct : val;
        }
        default: return val;
      }
    },
    onHit(attacker, target, dmg, info) {
      if (dmg <= 0 || !info || info.isDot) return;
      // Bị đánh mất máu
      if (target && !target.dead && target.skills && target.skills.has('adaptive')) {
        const st = ensureState(target);
        st.hurt++;
        applyMaxHpScale(target, st);
      }
      // Đánh trúng
      if (attacker && attacker !== target && !attacker.dead && attacker.skills && attacker.skills.has('adaptive')) {
        const st = ensureState(attacker);
        st.hit++;
      }
    },
    onBlock(defender) {
      if (!defender || defender.dead || !defender.skills || !defender.skills.has('adaptive')) return;
      const st = ensureState(defender);
      st.block++;
    },
    onDodge(defender) {
      if (!defender || defender.dead || !defender.skills || !defender.skills.has('adaptive')) return;
      const st = ensureState(defender);
      st.dodge++;
    },
    getHUDTags(f) {
      const st = f.pluginData && f.pluginData._adState;
      if (!f.skills.has('adaptive') || !st) return '';
      const total = st.hurt + st.block + st.dodge + st.hit;
      return total > 0 ? ` 🧬(${total})` : ' 🧬';
    },
  });
})();