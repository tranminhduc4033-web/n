'use strict';

// ==========================================================
// TOURNAMENT.JS - GIẢI ĐẤU 8 CẶP (16 NGƯỜI) & RƯƠNG 16 PHẦN THƯỞNG
// ==========================================================
const Tournament = {
  active: false,
  phase: 'idle', // 'idle' | 'fighting' | 'chest' | 'champion'
  entrants: [],
  rounds: [],
  roundIdx: 0,
  matchIdx: 0,
  chestTimer: 0,
  chestMax: 4.0,
  chestOpened: false,
  lastReward: null,
  lastWinner: null,
  savedMatchCfg: null,
  overlayEl: null,

  init() {
    if (this.overlayEl) return;
    const el = document.createElement('div');
    el.id = 'tourOverlay';
    el.style.cssText = 'position:fixed;inset:0;background:rgba(5,8,15,.90);backdrop-filter:blur(8px);z-index:60;display:none;align-items:center;justify-content:center;padding:12px;';
    document.body.appendChild(el);
    this.overlayEl = el;
  },

  openModal(autoRollIfEmpty = true) {
    this.init();
    if (autoRollIfEmpty && !this.rounds.length) this.generate16(false);
    this.renderModal();
    this.overlayEl.style.display = 'flex';
  },

  closeModal() {
    if (this.overlayEl) this.overlayEl.style.display = 'none';
  },

  rollTourCfg(cfg) {
    randCfg(cfg);
    // Giới hạn 50% max cho các chỉ số gây "trâu bất tử / câu giờ"
    const capRatios = {
      maxHp: 0.3,      // tối đa 3000 (gốc 10000)
      hpRegen: 0.2,    // tối đa 40/s (gốc 200)
      defense: 0.5,    // tối đa 150 (gốc 300)
      dodgeRate: 0.5,  // tối đa 49% (gốc 98%)
    };
    for (const d of STAT_DEFS) {
      const ratio = capRatios[d.key];
      if (!ratio) continue;
      const cap = d.max * ratio;
      if (cfg.stats[d.key] > cap) {
        const u = Math.random();
        const val = d.min + (Math.random() < 0.5 ? u : u * u) * (cap - d.min);
        cfg.stats[d.key] = clamp(Math.round(val / d.step) * d.step, d.min, cap);
      }
    }
    // 1. Giới hạn tối đa 5 skill (0..5)
    const maxSk = Math.floor(Math.random() * 6);
    cfg.skills = cfg.skills.sort(() => Math.random() - 0.5).slice(0, maxSk);

    // 2. Vũ khí hên xui (45% tay không, 55% random)
    cfg.weapon = Math.random() < 0.45
      ? 'none'
      : WEAPONS[Math.floor(Math.random() * WEAPONS.length)].id;

    // 3. Giáp hên xui
    if (cfg.skills.includes('plantMan')) {
      applyArmorSet(cfg, 'none');
    } else {
      const r = Math.random();
      if (r < 0.35) {
        applyArmorSet(cfg, 'none');
      } else if (r < 0.70) {
        cfg.armorSet = 'mixed';
        for (const pk of PART_KEYS) {
          const valid = ARMORS.filter(a => a.id === 'none' || a.parts.includes(pk));
          cfg.armors[pk] = Math.random() < 0.55
            ? 'none'
            : valid[Math.floor(Math.random() * valid.length)].id;
        }
      } else {
        applyArmorSet(cfg, ARMORS[Math.floor(Math.random() * ARMORS.length)].id);
      }
    }
  },

  generate16(includeMenuFighters = false) {
    this.entrants = [];
    const baseNames = [
      'Xanh', 'Đỏ', 'Vàng', 'Tím', 'Sói', 'Hổ', 'Rồng', 'Phượng',
      'Bão', 'Sét', 'Băng', 'Lửa', 'Gió', 'Đá', 'Bóng', 'Ánh',
    ];
    for (let i = 0; i < 16; i++) {
      let cfg;
      if (includeMenuFighters && i < matchConfig.count && fighterConfigs[i]) {
        cfg = JSON.parse(JSON.stringify(fighterConfigs[i]));
      } else {
        cfg = makeCfg(i);
        this.rollTourCfg(cfg);
        cfg.name = baseNames[i] || `P${i + 1}`;
      }
      this.entrants.push({ uid: i + 1, cfg, snapshot: null });
    }
    this.buildBracket();
    this.phase = 'idle';
    if (this.overlayEl && this.overlayEl.style.display === 'flex') this.renderModal();
  },

  buildBracket() {
    const shuffled = [...this.entrants].sort(() => Math.random() - 0.5);
    const r0 = [];
    for (let i = 0; i < 16; i += 2) r0.push({ a: shuffled[i], b: shuffled[i + 1], winner: null });
    this.rounds = [
      r0,
      Array.from({ length: 4 }, () => ({ a: null, b: null, winner: null })),
      Array.from({ length: 2 }, () => ({ a: null, b: null, winner: null })),
      [{ a: null, b: null, winner: null }],
    ];
    this.roundIdx = 0;
    this.matchIdx = 0;
    this.lastWinner = null;
    this.lastReward = null;
  },

  start() {
    if (!this.rounds.length) this.generate16(true);
    for (const e of this.entrants) e.snapshot = null;
    this.buildBracket();
    if (!this.savedMatchCfg) {
      this.savedMatchCfg = {
        count: matchConfig.count,
        autoRematch: matchConfig.autoRematch,
        origConfigs: [JSON.parse(JSON.stringify(fighterConfigs[0])), JSON.parse(JSON.stringify(fighterConfigs[1]))],
      };
    }
    this.active = true;
    matchConfig.count = 2;
    matchConfig.autoRematch = true;
    this.closeModal();
    if (typeof menuOverlay !== 'undefined') menuOverlay.classList.add('hidden');
    this.startCurrentMatch();
  },

  stop() {
    this.active = false;
    this.phase = 'idle';
    if (this.savedMatchCfg) {
      matchConfig.count = this.savedMatchCfg.count;
      matchConfig.autoRematch = this.savedMatchCfg.autoRematch;
      if (this.savedMatchCfg.origConfigs) {
        fighterConfigs[0] = this.savedMatchCfg.origConfigs[0];
        fighterConfigs[1] = this.savedMatchCfg.origConfigs[1];
      }
      this.savedMatchCfg = null;
    }
    this.closeModal();
  },

  getCurrentMatch() {
    const r = this.rounds[this.roundIdx];
    return r ? r[this.matchIdx] : null;
  },

  roundName(ri) {
    return ['Vòng 1/8 (8 cặp)', 'Tứ Kết (4 cặp)', 'Bán Kết (2 cặp)', 'Chung Kết'][ri] || 'Giải Đấu';
  },

  startCurrentMatch() {
    const m = this.getCurrentMatch();
    if (!m || !m.a || !m.b) { this.phase = 'champion'; return; }
    this.phase = 'fighting';
    fighterConfigs[0] = JSON.parse(JSON.stringify(m.a.cfg));
    fighterConfigs[1] = JSON.parse(JSON.stringify(m.b.cfg));
    matchConfig.count = 2;
    startMatch();
    if (m.a.snapshot && fighters[0]) this.applySnapshot(fighters[0], m.a.snapshot);
    if (m.b.snapshot && fighters[1]) this.applySnapshot(fighters[1], m.b.snapshot);
    spawnPopup(W / 2, CEIL + 86, `🏆 ${this.roundName(this.roundIdx)} — CẶP ${this.matchIdx + 1}`, '#fde047', 22);
  },

  captureSnapshot(f) {
    const safePd = {};
    if (f.pluginData) {
      for (const [k, v] of Object.entries(f.pluginData)) {
        if (typeof v === 'number' || typeof v === 'boolean' || typeof v === 'string' || v === null) safePd[k] = v;
      }
    }
    const flagKeys = [
      'godUsed', 'trueGodUsed', 'evilUsed', 'bloodGodUsed', 'portalGodUsed',
      'demonUsed', 'demonKingUsed', 'unyieldingUsed', 'animeUsed', 'isekaiUsed',
      'lifeBtnUsed', 'werewolfUsed', 'assassinBackstabUsed', 'dragonCalled',
      'chairUsed', 'chairBuffMult', 'nukeUsed', 'netUsed', 'domainTriggered', 'jetpackBlown',
    ];
    const flags = {};
    for (const k of flagKeys) flags[k] = f[k];

    const parts = JSON.parse(JSON.stringify(f.parts));
    // Đảm bảo nếu thắng nhờ Rồng/Thú khi chủ đã ngã thì giữ tối thiểu 1 HP đầu/thân để bước vào rương
    if (parts.head.hp <= 0) parts.head.hp = 1;
    if (parts.torso.hp <= 0) parts.torso.hp = 1;

    return {
      parts,
      armor: JSON.parse(JSON.stringify(f.armor)),
      baseStats: { ...f.baseStats },
      skills: [...f.skills],
      weaponId: f.weaponId,
      weaponUpgraded: f.weaponUpgraded,
      divineShieldActive: f.divineShieldActive,
      mp: f.mp,
      statMult: f.statMult,
      geniusBonus: f.geniusBonus,
      flags,
      pluginData: safePd,
    };
  },

  applySnapshot(f, snap) {
    f.baseStats = { ...snap.baseStats };
    f.parts = JSON.parse(JSON.stringify(snap.parts));
    f.armor = JSON.parse(JSON.stringify(snap.armor));
    f.skills = new Set(snap.skills);
    f.hasMpSkills = [...f.skills].some(id => SMAP[id] && (SMAP[id].mp > 0 || id === 'heal'));
    f.weaponId = snap.weaponId;
    f.weaponUpgraded = !!snap.weaponUpgraded;
    f.divineShieldActive = !!snap.divineShieldActive;
    f.mp = clamp(snap.mp, 0, f.baseStats.mp);
    f.statMult = snap.statMult || 1;
    f.geniusBonus = snap.geniusBonus || 0;
    if (snap.flags) Object.assign(f, snap.flags);
    if (snap.pluginData) Object.assign(f.pluginData, snap.pluginData);
    f.scale = f.calcScale();
    f.updateBoneLens();
    f.hp = Math.max(1, Math.round(f.totalHp()));
    f.displayHp = f.hp;
  },

  rollChestReward(snap) {
    const roll = Math.floor(Math.random() * 16); // 0..15 (16 kết quả)
    const maxTot = Math.max(1, Object.values(snap.parts).reduce((a, p) => a + p.max, 0));

    const healPct = (pct, fullCure) => {
      for (const p of Object.values(snap.parts)) {
        if (fullCure) {
          p.hp = p.max; p.broken = false; p.shrunk = false; p.c50 = false; p.c75 = false;
          p.paralyze = 0; p.accPen = 0; p.spdPen = 0; p.atkSpdPen = 0; p.dmgPen = 0; p.defPen = 0; p.jumpPen = 0;
        } else {
          p.hp = Math.min(p.max, p.hp + p.max * pct);
        }
      }
    };

    if (roll === 0) { healPct(0.25, false); return { roll: 1, title: 'HỒI 25% MÁU', color: '#4ade80', lines: ['+25% HP các bộ phận'] }; }
    if (roll === 1) { healPct(0.50, false); return { roll: 2, title: 'HỒI 50% MÁU', color: '#4ade80', lines: ['+50% HP các bộ phận'] }; }
    if (roll === 2) { healPct(1.00, true); return { roll: 3, title: 'HỒI 100% MÁU', color: '#fef08a', lines: ['Hồi đầy toàn bộ cơ thể & chữa gãy chi!'] }; }

    if (roll >= 3 && roll <= 7) {
      const count = roll - 2; // 1..5 skill
      const lines = [];
      for (let i = 0; i < count; i++) {
        const sk = SKILLS[Math.floor(Math.random() * SKILLS.length)];
        if (snap.skills.includes(sk.id)) {
          lines.push(`• ${sk.name} (Đã có — bỏ qua)`);
        } else {
          snap.skills.push(sk.id);
          lines.push(`+ ${sk.name}`);
        }
      }
      return { roll: roll + 1, title: `+${count} SKILL NGẪU NHIÊN`, color: '#c084fc', lines };
    }

    if (roll === 8) {
      const pool = WEAPONS.filter(w => w.id !== 'none');
      const w = pool[Math.floor(Math.random() * pool.length)];
      snap.weaponId = w.id;
      snap.weaponUpgraded = false;
      snap.divineShieldActive = (w.id === 'divineShield');
      return { roll: 9, title: 'ĐỔI VŨ KHÍ NGẪU NHIÊN', color: '#38bdf8', lines: [`→ ${w.name}`] };
    }

    if (roll >= 9 && roll <= 14) {
      const count = roll - 8; // 1..6 mảnh giáp
      if (snap.skills.includes('plantMan')) {
        return { roll: roll + 1, title: `+${count} MẢNH GIÁP`, color: '#86efac', lines: ['Người Thực Vật khóa giáp — không mặc được!'] };
      }
      const pool = ARMORS.filter(a => a.id !== 'none' && a.parts && a.parts.length);
      const lines = [];
      for (let i = 0; i < count; i++) {
        const a = pool[Math.floor(Math.random() * pool.length)];
        const pk = a.parts[Math.floor(Math.random() * a.parts.length)];
        snap.armor[pk] = { id: a.id, dur: a.dur, maxDur: a.dur, assembled: true, crits: 0, timer: a.bomb ? rand(6, 13) : 0 };
        lines.push(`+ ${PART_LABELS[pk]}: ${a.name}`);
      }
      return { roll: roll + 1, title: `+${count} MẢNH GIÁP`, color: '#fb923c', lines };
    }

    // roll === 15: Buff 1 chỉ số ngẫu nhiên +5%..+10%
    const defs = STAT_DEFS.filter(d => d.key !== 'height');
    const d = defs[Math.floor(Math.random() * defs.length)];
    const pct = rand(5, 10);
    const oldVal = snap.baseStats[d.key] || 0;
    const newVal = +(oldVal > 0 ? oldVal * (1 + pct / 100) : d.step).toFixed(2);
    snap.baseStats[d.key] = newVal;
    if (d.key === 'maxHp') {
      const ratio = newVal / Math.max(1, oldVal || 1);
      for (const p of Object.values(snap.parts)) p.max = Math.max(2, Math.round(p.max * ratio));
    }
    return {
      roll: 16,
      title: `BUFF CHỈ SỐ (+${pct.toFixed(1)}%)`,
      color: '#fde047',
      lines: [`${d.label}: ${oldVal} → ${newVal}`],
    };
  },

  onMatchEnded() {
    if (!this.active || this.phase !== 'fighting') return false;
    const m = this.getCurrentMatch();
    if (!m) return false;

    const fA = fighters.find(f => f.id === 1);
    const fB = fighters.find(f => f.id === 2);
    let winIsA = true;
    if (fA && fB) {
      if (!fA.dead && fB.dead) winIsA = true;
      else if (fA.dead && !fB.dead) winIsA = false;
      else winIsA = (fA.matchStats.dmgDealt >= fB.matchStats.dmgDealt);
    }

    const winFighter = winIsA ? fA : fB;
    const winEnt = winIsA ? m.a : m.b;
    m.winner = winEnt;
    if (winFighter) winEnt.snapshot = this.captureSnapshot(winFighter);

    // Đưa người thắng vào vòng trong
    const nextR = this.rounds[this.roundIdx + 1];
    if (nextR) {
      const nextM = nextR[Math.floor(this.matchIdx / 2)];
      if (this.matchIdx % 2 === 0) nextM.a = winEnt;
      else nextM.b = winEnt;
    }

    this.lastWinner = winEnt;
    if (!nextR) {
      // Đã xong Chung Kết
      this.phase = 'champion';
      this.lastReward = null;
      playSFX('isekaiChime');
      return true;
    }

    this.lastReward = this.rollChestReward(winEnt.snapshot);
    this.phase = 'chest';
    this.chestTimer = this.chestMax;
    this.chestOpened = false;
    return true;
  },

  tick(rawDt) {
    if (!this.active || this.phase !== 'chest') return;
    if (this.overlayEl && this.overlayEl.style.display === 'flex') return;
    this.chestTimer -= rawDt;
    const t = 1 - this.chestTimer / this.chestMax;
    if (t >= 0.22 && !this.chestOpened) {
      this.chestOpened = true;
      playSFX('music');
      spawnRing(W / 2, FLOOR - 36, this.lastReward ? this.lastReward.color : '#fde047', 220, 10);
      spawnParts(W / 2, FLOOR - 36, '#fde047', 28, 12, 28, 4.5);
    }
    if (this.chestTimer <= 0) {
      this.matchIdx++;
      if (this.matchIdx >= this.rounds[this.roundIdx].length) {
        this.roundIdx++;
        this.matchIdx = 0;
      }
      this.startCurrentMatch();
    }
  },

  drawOverlay(ctx) {
    if (!this.active) return;

    // Nhãn vòng đấu góc trên cùng
    if (this.phase === 'fighting') {
      ctx.save();
      ctx.font = '800 11.5px system-ui';
      ctx.textAlign = 'center';
      ctx.fillStyle = '#fde047';
      ctx.fillText(`🏆 ${this.roundName(this.roundIdx)} · Cặp ${this.matchIdx + 1}/${this.rounds[this.roundIdx].length}`, W / 2, 24);
      ctx.restore();
      return;
    }

    if (this.phase === 'chest') {
      const cx = W / 2, cy = FLOOR - 6;
      const rw = this.lastReward;
      ctx.save();
      ctx.fillStyle = 'rgba(4,7,14,.58)';
      ctx.fillRect(0, 0, W, H);

      // Rương gỗ viền vàng giữa sân
      if (this.chestOpened) {
        const lg = ctx.createRadialGradient(cx, cy - 34, 8, cx, cy - 34, 150);
        lg.addColorStop(0, 'rgba(254,240,138,.62)');
        lg.addColorStop(1, 'rgba(254,240,138,0)');
        ctx.fillStyle = lg;
        ctx.beginPath(); ctx.arc(cx, cy - 34, 150, 0, 6.283); ctx.fill();
      }
      ctx.translate(cx, cy);
      ctx.fillStyle = '#78350f'; ctx.strokeStyle = '#fbbf24'; ctx.lineWidth = 4;
      ctx.fillRect(-48, -52, 96, 52); ctx.strokeRect(-48, -52, 96, 52);
      ctx.save();
      ctx.translate(-48, -52);
      if (this.chestOpened) ctx.rotate(-0.85);
      ctx.fillStyle = '#92400e';
      ctx.fillRect(0, -26, 96, 26); ctx.strokeRect(0, -26, 96, 26);
      ctx.restore();
      ctx.fillStyle = '#fde047'; ctx.fillRect(-10, -34, 20, 18);
      ctx.restore();

      // Bảng kết quả mở rương (16 kết quả)
      ctx.save();
      ctx.textAlign = 'center';
      ctx.font = '900 28px system-ui';
      ctx.fillStyle = '#fef08a';
      ctx.fillText(`🎁 ${(this.lastWinner ? this.lastWinner.cfg.name : '').toUpperCase()} MỞ RƯƠNG!`, cx, 118);

      if (this.chestOpened && rw) {
        const pw = 540, ph = 86 + rw.lines.length * 24, px = cx - pw / 2, py = 148;
        ctx.fillStyle = 'rgba(12,18,32,.92)'; ctx.strokeStyle = rw.color; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.roundRect(px, py, pw, ph, 14); ctx.fill(); ctx.stroke();
        ctx.font = '800 13px monospace'; ctx.fillStyle = '#94a3b8';
        ctx.fillText(`Ô ${rw.roll} / 16`, cx, py + 26);
        ctx.font = '900 22px system-ui'; ctx.fillStyle = rw.color;
        ctx.fillText(rw.title, cx, py + 56);
        ctx.font = '700 14px system-ui'; ctx.fillStyle = '#e2e8f0';
        rw.lines.forEach((ln, i) => ctx.fillText(ln, cx, py + 84 + i * 24));
      }
      ctx.font = '700 12px system-ui'; ctx.fillStyle = '#cbd5e1';
      ctx.fillText(`Trận tiếp theo sau ${Math.max(0, this.chestTimer).toFixed(1)}s...`, cx, H - 18);
      ctx.restore();
    } else if (this.phase === 'champion') {
      ctx.save();
      ctx.fillStyle = 'rgba(6,10,20,.65)'; ctx.fillRect(0, 0, W, H);
      ctx.textAlign = 'center';
      ctx.font = '900 46px system-ui'; ctx.fillStyle = '#fef08a';
      setGlow(ctx, '#f59e0b', 28);
      ctx.fillText(`👑 VÔ ĐỊCH: ${(this.lastWinner ? this.lastWinner.cfg.name : '').toUpperCase()} 👑`, W / 2, H / 2 - 20);
      ctx.shadowBlur = 0;
      ctx.font = '700 15px system-ui'; ctx.fillStyle = '#cbd5e1';
      ctx.fillText('Bấm nút "🏆 Giải Đấu" ở thanh dưới để xem sơ đồ hoặc tạo giải mới', W / 2, H / 2 + 26);
      ctx.restore();
    }
  },

  renderModal() {
    const el = this.overlayEl;
    if (!el) return;
    const colsHtml = this.rounds.map((r, ri) => {
      const mHtml = r.map((m, mi) => {
        const isCur = this.active && this.phase === 'fighting' && ri === this.roundIdx && mi === this.matchIdx;
        const nA = m.a ? m.a.cfg.name : '—';
        const nB = m.b ? m.b.cfg.name : '—';
        const cA = m.winner && m.winner === m.a ? 'color:#4ade80;font-weight:800;' : '';
        const cB = m.winner && m.winner === m.b ? 'color:#4ade80;font-weight:800;' : '';
        return `<div style="background:${isCur ? '#1e3a5f' : '#111a2b'};border:1px solid ${isCur ? '#fde047' : 'rgba(148,163,184,.22)'};border-radius:7px;padding:5px 8px;font-size:11.5px;min-width:142px;">
          <div style="${cA}">${nA}</div>
          <div style="border-top:1px solid rgba(148,163,184,.14);margin:2px 0;"></div>
          <div style="${cB}">${nB}</div>
        </div>`;
      }).join('');
      return `<div style="display:flex;flex-direction:column;gap:8px;justify-content:space-around;flex:0 0 auto;">
        <div style="font-size:11px;font-weight:800;color:#fde047;text-align:center;">${this.roundName(ri)}</div>
        ${mHtml}
      </div>`;
    }).join('');

    el.innerHTML = `<div style="width:min(1180px,100%);max-height:92vh;background:#0d1421;border:1px solid rgba(148,163,184,.3);border-radius:14px;display:flex;flex-direction:column;overflow:hidden;">
      <div style="padding:11px 16px;background:#121c2e;border-bottom:1px solid rgba(148,163,184,.2);display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;">
        <b style="color:#fde047;font-size:15px;">🏆 GIẢI ĐẤU 8 CẶP (16 NGƯỜI · RƯƠNG 16 PHẦN THƯỞNG)</b>
        <div style="display:flex;gap:6px;flex-wrap:wrap;">
          <button id="tBtnRand" class="random-btn">🎲 Random 16</button>
          <button id="tBtnStart" class="primary" style="padding:5px 14px;font-size:12.5px;">▶ Bắt đầu Giải</button>
          <button id="tBtnStop">Thoát Giải</button>
          <button id="tBtnClose">Đóng</button>
        </div>
      </div>
      <div style="padding:14px;overflow:auto;-webkit-overflow-scrolling:touch;display:flex;gap:14px;justify-content:space-between;min-height:360px;">
        ${colsHtml}
      </div>
    </div>`;

    el.querySelector('#tBtnRand').onclick = () => this.generate16(false);
    el.querySelector('#tBtnStart').onclick = () => this.start();
    el.querySelector('#tBtnStop').onclick = () => { this.stop(); startMatch(); };
    el.querySelector('#tBtnClose').onclick = () => this.closeModal();
  },
};