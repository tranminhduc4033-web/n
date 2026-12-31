'use strict';

// ==========================================================
// MENU_UI.JS - MENU 3 TAB GỌN ĐẸP · PREVIEW · TOOLTIP · CHỈNH ĐIỂM · LEO THÁP
// ==========================================================
const MenuUI = {
  activeGroup: 'basic',
  activeFighterIdx: 0,
  editFloorNum: 1,
  cardTabs: ['equip', 'equip', 'equip', 'equip'], // 'equip' | 'skills' | 'stats'
  cardSearch: ['', '', '', ''],
  cardGroups: ['basic', 'basic', 'basic', 'basic'],
  _cardCatScrolls: [0, 0, 0, 0],
  _justSwitchedTab: -1,
  showFloorTools: false,
  tooltipEl: null,
  pointModalEl: null,
  holdTimer: null,
  dragPayload: null,
  _catDrag: { on: false, bar: null, startX: 0, startScroll: 0, moved: false },
  _winBound: false,
  _previews: [],
  _animRunning: false,

  startPreviewLoop() {
    if (this._animRunning) return;
    this._animRunning = true;
    const step = ts => {
      if (menuOverlay.classList.contains('hidden')) {
        this._animRunning = false;
        return;
      }
      const t = ts * 0.001;
      this._previews.forEach((pv, i) => this.drawStickmanPreview(pv.cv, pv.cfg, pv.facing, t + i * 1.1));
      requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  },

  ensureStyle() {
    if (document.getElementById('menuUiStyles')) return;
    const st = document.createElement('style');
    st.id = 'menuUiStyles';
    st.textContent = `
      .mui-modebar{display:flex;flex-wrap:wrap;gap:6px;align-items:center;padding:8px 12px;background:#0a111e;border-bottom:1px solid rgba(148,163,184,.2);}
      .mui-mode-btn{padding:6px 12px;border-radius:8px;font-weight:800;font-size:12px;border:1px solid rgba(148,163,184,.28);background:#152033;color:#cbd5e1;cursor:pointer;}
      .mui-mode-btn.on{background:linear-gradient(135deg,#38bdf8,#818cf8);color:#061220;border-color:transparent;box-shadow:0 0 14px rgba(56,189,248,.45);}
      .mui-mode-btn.tower.on{background:linear-gradient(135deg,#f59e0b,#ef4444);color:#1a0705;box-shadow:0 0 14px rgba(245,158,11,.45);}
      .mui-floortools{display:flex;flex-wrap:wrap;gap:6px;align-items:center;padding:7px 12px;background:#0d1626;border-bottom:1px solid rgba(148,163,184,.16);}
      #fighterCards{display:flex !important;flex-direction:column !important;gap:8px !important;height:100%;min-height:0;}
      .mui-catwrap{display:flex;align-items:center;gap:4px;background:#0d1524;border-bottom:1px solid rgba(148,163,184,.18);padding:6px 8px;min-width:0;}
      .mui-catarr{flex:0 0 auto;padding:6px 9px;border-radius:7px;background:#152033;color:#fde047;border:1px solid rgba(148,163,184,.25);cursor:pointer;font-weight:900;}
      .mui-catbar{flex:1 1 auto;min-width:0;display:flex;gap:6px;overflow-x:auto;padding:2px 4px;scrollbar-width:none;-webkit-overflow-scrolling:touch;cursor:grab;}
      .mui-catbar:active{cursor:grabbing;}
      .mui-catbar::-webkit-scrollbar{display:none;}
      .mui-top-sticky{position:sticky;top:0;z-index:25;background:#0d1421;box-shadow:0 6px 18px rgba(0,0,0,.5);}
      .mui-cat{flex:0 0 auto;padding:6px 11px;border-radius:8px;font-size:11.5px;font-weight:700;background:#131d30;color:#94a3b8;border:1px solid rgba(148,163,184,.22);cursor:pointer;transition:.15s;}
      .mui-cat.on{background:rgba(56,189,248,.22);color:#e0f2fe;border-color:#38bdf8;box-shadow:0 0 12px rgba(56,189,248,.45);}
      .mui-layout{display:grid;gap:10px;align-items:stretch;width:100%;flex:1 1 auto;min-height:0;}
      .mui-layout.cols-2{grid-template-columns:repeat(2,minmax(0,1fr));}
      .mui-layout.cols-3{grid-template-columns:repeat(3,minmax(0,1fr));}
      .mui-layout.cols-4{grid-template-columns:repeat(4,minmax(0,1fr));}
      .mui-layout.cols-4 .mui-hero{grid-template-columns:1fr;}
      .mui-layout.cols-4 .mui-preview-box{width:100%;height:112px;}
      .mui-layout.cols-4 .stat-row{grid-template-columns:72px 1fr 46px;font-size:10.5px;}
      .mui-layout.cols-3 .mui-hero{grid-template-columns:104px 1fr;}
      .mui-layout.cols-3 .mui-preview-box{width:104px;height:114px;}
      @media(max-width:960px){.mui-layout.cols-4{grid-template-columns:repeat(2,minmax(0,1fr));}}
      @media(max-width:680px){.mui-layout.cols-2,.mui-layout.cols-3,.mui-layout.cols-4{grid-template-columns:1fr;}}
      .mui-card{background:#111a2b;border:1px solid rgba(148,163,184,.24);border-radius:12px;display:flex;flex-direction:column;height:100%;min-height:0;overflow:hidden;position:relative;}
      .mui-sticky-top{position:sticky;top:0;z-index:5;background:#131e33;padding:8px 10px;border-bottom:1px solid rgba(148,163,184,.2);display:flex;justify-content:space-between;align-items:center;gap:6px;flex-wrap:nowrap;overflow-x:auto;scrollbar-width:none;}
      .mui-sticky-top::-webkit-scrollbar{display:none;}
      .mui-pts-pill{font-size:11px;font-weight:800;padding:3px 9px;border-radius:999px;background:#1e293b;color:#fde047;border:1px solid rgba(253,224,71,.4);}
      .mui-pts-pill.over{background:#7f1d1d;color:#fecaca;border-color:#ef4444;}
      .mui-scroll-body{overflow-y:auto;scrollbar-gutter:stable;padding:10px;display:flex;flex-direction:column;gap:8px;flex:1 1 auto;min-height:0;}
      .mui-tab-pane{display:flex;flex-direction:column;gap:7px;flex:1 1 auto;min-height:0;}
      .mui-tab-pane.anim{animation:muiTabIn .16s cubic-bezier(.2,.8,.2,1);}
      @keyframes muiTabIn{from{opacity:0;transform:translateY(5px);}to{opacity:1;transform:none;}}
      .mui-catwrap.in-card{background:#0b1220;border:1px solid rgba(148,163,184,.18);border-radius:8px;padding:4px 5px;flex:0 0 auto;}
      .mui-catwrap.in-card .mui-cat{padding:4px 8px;font-size:10.5px;}
      .mui-catwrap.in-card .mui-catarr{padding:4px 7px;font-size:10.5px;}
      .mui-hero{display:grid;grid-template-columns:116px 1fr;gap:10px;align-items:center;}
      .mui-hero>div{min-width:0;}
      .mui-card select,.mui-card input[type="text"],.mui-card input[type="search"]{width:100%;min-width:0;max-width:100%;box-sizing:border-box;}
      .mui-preview-box{width:116px;height:124px;border-radius:10px;background:radial-gradient(circle at 50% 45%,#17253e,#080d17);border:1.5px dashed rgba(148,163,184,.32);display:flex;flex-direction:column;align-items:center;justify-content:center;position:relative;transition:.15s;}
      .mui-preview-box.drop-over{border-color:#fde047;box-shadow:0 0 18px rgba(253,224,71,.5);background:#1b2a47;}
      .mui-preview-box canvas{width:100% !important;height:100% !important;object-fit:contain;display:block;}
      .mui-tabs{display:grid;grid-template-columns:repeat(3,1fr);gap:4px;background:#0a111e;padding:4px;border-radius:9px;border:1px solid rgba(148,163,184,.18);}
      .mui-tab{padding:5px 4px;border-radius:6px;font-size:11px;font-weight:700;background:transparent;border:none;color:#94a3b8;cursor:pointer;text-align:center;transition:.12s;}
      .mui-tab:hover{color:#e2e8f0;background:rgba(148,163,184,.08);}
      .mui-tab.on{background:rgba(56,189,248,.22);color:#e0f2fe;box-shadow:inset 0 0 0 1px rgba(56,189,248,.5);}
      .mui-chips-box{flex:1 1 auto;min-height:130px;overflow-y:auto;scrollbar-gutter:stable;padding:7px;background:rgba(11,17,28,.65);border:1px solid rgba(148,163,184,.18);border-radius:8px;display:flex;flex-wrap:wrap;align-content:flex-start;gap:5px;scrollbar-width:thin;}
      .mui-chip{font-size:11px;padding:4.5px 8px;border-radius:6px;border:1px solid rgba(148,163,184,.25);background:#0f172a;color:#94a3b8;cursor:pointer;transition:.14s;user-select:none;}
      .mui-chip:hover{border-color:#cbd5e1;color:#fff;}
      .mui-chip.on{background:rgba(56,189,248,.22);border-color:#38bdf8;color:#e0f2fe;font-weight:700;box-shadow:0 0 10px rgba(56,189,248,.42);}
      .mui-chip.locked{opacity:.35;text-decoration:line-through;border-color:rgba(239,68,68,.55);cursor:not-allowed;}
      .mui-tower-fog{position:relative;background:#070b13;border:1px solid rgba(148,163,184,.2);border-radius:12px;padding:24px 14px;text-align:center;color:#94a3b8;display:flex;flex-direction:column;align-items:center;justify-content:center;height:100%;min-height:260px;filter:brightness(.82);}
      .mui-tooltip{position:fixed;z-index:999;pointer-events:none;background:rgba(7,11,20,.96);border:1.5px solid #fde047;border-radius:9px;padding:7px 10px;max-width:250px;box-shadow:0 10px 28px rgba(0,0,0,.75);font-size:11.5px;color:#e2e8f0;display:none;}
      .mui-modal{position:fixed;inset:0;z-index:90;background:rgba(4,7,14,.86);backdrop-filter:blur(6px);display:none;align-items:center;justify-content:center;padding:12px;}
      .mui-modal-box{width:min(920px,100%);max-height:88vh;background:#0f172a;border:1px solid rgba(148,163,184,.35);border-radius:14px;display:flex;flex-direction:column;overflow:hidden;}
      @media(max-width:960px){.mui-layout.cols-4 .mui-card,.mui-layout.cols-4 .mui-tower-fog{height:500px;}}
      @media(max-width:680px), (max-height:560px){
        #fighterCards{height:auto;}
        .mui-layout{flex:0 0 auto;}
        .mui-card{height:auto;max-height:none;overflow:visible;}
        .mui-scroll-body{overflow-y:visible;padding:8px;scrollbar-gutter:auto;}
        .mui-chips-box{flex:0 0 auto;min-height:140px;max-height:230px;}
        .mui-sticky-top{position:static;}
      }
      @media(max-width:520px){.mui-hero{grid-template-columns:1fr;}.mui-preview-box{width:100%;height:112px;}}
      @media (max-height: 560px) {
        .menu-overlay{padding:4px;}
        .menu-box{max-height:98vh;border-radius:10px;}
        .menu-header{padding:4px 10px;gap:4px;}
        .menu-globals{gap:6px;flex-wrap:nowrap;overflow-x:auto;scrollbar-width:none;width:100%;}
        .menu-globals::-webkit-scrollbar{display:none;}
        .menu-body{padding:6px;}
        .menu-footer{padding:4px 10px;}
        .menu-footer button.primary{padding:5px 14px;font-size:12px;}
        .mui-top-sticky{position:static;box-shadow:none;}
        .mui-modebar{padding:4px 6px;gap:4px;flex-wrap:nowrap;overflow-x:auto;scrollbar-width:none;}
        .mui-modebar::-webkit-scrollbar{display:none;}
        .mui-mode-btn,.mui-modebar button,.mui-modebar select{flex:0 0 auto;padding:4px 8px;font-size:10.5px;}
        .mui-catwrap{padding:3px 6px;}
        .mui-cat{padding:4px 8px;font-size:10.5px;}
        .mui-card{height:auto;max-height:none;overflow:visible;}
        .mui-scroll-body{overflow-y:visible;padding:7px;gap:6px;}
        .mui-sticky-top{position:static;padding:5px 8px;}
      }
    `;
    document.head.appendChild(st);
    if (!this._winBound) {
      this._winBound = true;
      window.addEventListener('pointermove', e => {
        const st = this._catDrag;
        if (!st.on || !st.bar) return;
        const dx = e.clientX - st.startX;
        if (Math.abs(dx) > 5) st.moved = true;
        if (st.moved) st.bar.scrollLeft = st.startScroll - dx;
      });
      const endDrag = () => {
        const st = this._catDrag;
        if (st.on && st.bar) {
          if (st.cardIdx !== undefined) this._cardCatScrolls[st.cardIdx] = st.bar.scrollLeft;
          else this._catScroll = st.bar.scrollLeft;
        }
        st.on = false;
      };
      window.addEventListener('pointerup', endDrag);
      window.addEventListener('pointercancel', endDrag);
    }
  },

  ensureTooltip() {
    if (this.tooltipEl) return this.tooltipEl;
    const el = document.createElement('div');
    el.className = 'mui-tooltip';
    document.body.appendChild(el);
    this.tooltipEl = el;
    document.addEventListener('pointerup', () => { clearTimeout(this.holdTimer); this.hideTooltip(); });
    return el;
  },

  showTooltip(x, y, title, pts, extra = '') {
    const el = this.ensureTooltip();
    const pCol = pts > 0 ? '#fde047' : (pts < 0 ? '#f87171' : '#94a3b8');
    el.innerHTML = `<div style="font-weight:800;color:#fff;">${title}</div>
      <div style="font-weight:800;color:${pCol};margin-top:2px;">Điểm: ${pts >= 0 ? '+' : ''}${pts}đ</div>
      ${extra ? `<div style="color:#94a3b8;font-size:10.5px;margin-top:2px;">${extra}</div>` : ''}`;
    el.style.display = 'block';
    el.style.left = clamp(x + 12, 8, window.innerWidth - 260) + 'px';
    el.style.top = clamp(y - 16, 8, window.innerHeight - 95) + 'px';
  },

  hideTooltip() {
    if (this.tooltipEl) this.tooltipEl.style.display = 'none';
  },

  bindTooltip(el, getInfo) {
    el.addEventListener('pointerenter', e => {
      if (e.pointerType === 'mouse') {
        const info = getInfo();
        this.showTooltip(e.clientX, e.clientY, info.title, info.pts, info.extra);
      }
    });
    el.addEventListener('pointerleave', () => this.hideTooltip());
    el.addEventListener('touchstart', e => {
      clearTimeout(this.holdTimer);
      const t = e.touches[0];
      this.holdTimer = setTimeout(() => {
        const info = getInfo();
        this.showTooltip(t.clientX, t.clientY, info.title, info.pts, info.extra);
      }, 320);
    }, { passive: true });
    el.addEventListener('touchend', () => { clearTimeout(this.holdTimer); this.hideTooltip(); });
  },

  drawStickmanPreview(cv, cfg, facing, t = 0) {
    const pctx = cv.getContext('2d');
    const Wp = cv.width, Hp = cv.height;
    pctx.clearRect(0, 0, Wp, Hp);
    const col = COLORS[cfg.colorIdx] || COLORS[0];
    const rawS = clamp((cfg.stats.height || 170) / 170, 0.52, 1.35);
    const s = Math.min(rawS * 0.86, (Hp - 26) / 118);
    const cx = Wp / 2, baseY = Hp - 12;
    const hip = { x: cx, y: baseY - 46 * s };
    const breath = Math.sin(t * 3.6) * 2.2 * s;
    const sway = Math.sin(t * 2.8) * 3.2 * s;
    const chest = { x: cx + facing * 4 * s, y: hip.y - 28 * s + breath };
    const head = { x: chest.x + facing * 2 * s, y: chest.y - 19 * s + breath * 0.4, r: 10.5 * s };
    const lElbow = { x: chest.x - facing * 12 * s, y: chest.y + 8 * s };
    const lHand = { x: lElbow.x - facing * 8 * s, y: lElbow.y + 12 * s - sway * 0.7 };
    const rElbow = { x: chest.x + facing * 13 * s, y: chest.y + 8 * s };
    const rHand = { x: rElbow.x + facing * 12 * s, y: rElbow.y + 3 * s + sway };
    const lKnee = { x: hip.x - facing * 6 * s, y: hip.y + 22 * s };
    const lFoot = { x: hip.x - facing * 10 * s, y: baseY };
    const rKnee = { x: hip.x + facing * 8 * s, y: hip.y + 22 * s };
    const rFoot = { x: hip.x + facing * 10 * s, y: baseY };

    const sk = new Set(cfg.skills || []);
    const isGod = ['godForm', 'trueGod', 'evilGod', 'bloodGod', 'portalGod', 'destroyGod'].some(id => sk.has(id));
    if (isGod) {
      pctx.save();
      const g = pctx.createRadialGradient(chest.x, chest.y + 8, 4, chest.x, chest.y + 8, 52 * s);
      g.addColorStop(0, sk.has('evilGod') || sk.has('destroyGod') ? 'rgba(168,85,247,.5)' : (sk.has('bloodGod') ? 'rgba(220,38,38,.5)' : 'rgba(254,240,138,.5)'));
      g.addColorStop(1, 'rgba(0,0,0,0)');
      pctx.fillStyle = g;
      pctx.beginPath(); pctx.arc(chest.x, chest.y + 8, 52 * s, 0, 6.283); pctx.fill();
      pctx.restore();
    }

    pctx.save();
    if (cfg.armors && cfg.armors.torso === 'cloak') pctx.globalAlpha = 0.28;
    pctx.lineCap = 'round';
    pctx.strokeStyle = sk.has('plantMan') ? '#16a34a' : (sk.has('ironBody') ? '#94a3b8' : col.main);
    pctx.shadowColor = col.main; pctx.shadowBlur = 10;
    const line = (a, b, w) => { pctx.lineWidth = Math.max(2, w * s); pctx.beginPath(); pctx.moveTo(a.x, a.y); pctx.lineTo(b.x, b.y); pctx.stroke(); };
    line(hip, lKnee, 8); line(lKnee, lFoot, 7.5);
    line(chest, lElbow, 7); line(lElbow, lHand, 6.5);
    line(hip, chest, sk.has('obese') ? 17 : 10.5);
    line(chest, head, 7);
    line(hip, rKnee, 8.5); line(rKnee, rFoot, 8);
    line(chest, rElbow, 7.5); line(rElbow, rHand, 7);

    pctx.strokeStyle = col.acc; pctx.lineWidth = Math.max(2, 4.5 * s);
    pctx.beginPath();
    pctx.moveTo(head.x - facing * 6 * s, head.y - 2 * s);
    pctx.quadraticCurveTo(head.x - facing * 18 * s, head.y + Math.sin(t * 6) * 5 * s, head.x - facing * 28 * s, head.y + 5 * s + Math.cos(t * 6) * 6 * s);
    pctx.stroke();
    pctx.strokeStyle = sk.has('plantMan') ? '#16a34a' : (sk.has('ironBody') ? '#94a3b8' : col.main);
    pctx.fillStyle = pctx.strokeStyle;
    pctx.beginPath(); pctx.arc(head.x, head.y, head.r, 0, 6.283); pctx.fill();
    pctx.shadowBlur = 0;
    pctx.strokeStyle = col.acc; pctx.lineWidth = 3 * s;
    pctx.beginPath(); pctx.moveTo(head.x - head.r * 0.85, head.y - 2.5 * s); pctx.lineTo(head.x + head.r * 0.85, head.y - 2.5 * s); pctx.stroke();
    pctx.fillStyle = '#0f172a';
    pctx.beginPath(); pctx.arc(head.x + facing * 4.5 * s, head.y + 2 * s, 1.8 * s, 0, 6.283); pctx.fill();

    const armObj = {};
    for (const pk of PART_KEYS) {
      const id = (cfg.armors && cfg.armors[pk]) || 'none';
      const ad = AMAP[id] || AMAP.none;
      armObj[pk] = { id, dur: ad.dur || 1, maxDur: ad.dur || 1, assembled: true, timer: 5 };
    }
    const mockF = {
      scale: s, facing, weaponUpgraded: false, weaponId: cfg.weapon || 'none',
      hip, chest, head, lElbow, lHand, rElbow, rHand, lKnee, lFoot, rKnee, rFoot,
      armor: armObj, eatenParts: {}, state: 'RUN', pluginData: {}, isJetpackFlying: false,
      getWeapon() { return WMAP[this.weaponId] || WMAP.none; },
    };
    if (typeof Fighter !== 'undefined') {
      if (Fighter.prototype.drawArmor) Fighter.prototype.drawArmor.call(mockF, pctx);
      if (mockF.weaponId !== 'none' && Fighter.prototype.drawWeapon) Fighter.prototype.drawWeapon.call(mockF, pctx);
    }
    if (sk.has('king') && typeof drawRoyalCrown === 'function') drawRoyalCrown(pctx, head.x, head.y - head.r, s);
    pctx.restore();
  },

  openPointEditor() {
    this.ensureStyle();
    if (!this.pointModalEl) {
      const m = document.createElement('div');
      m.className = 'mui-modal';
      document.body.appendChild(m);
      this.pointModalEl = m;
    }
    const m = this.pointModalEl;
    const renderRows = (title, list, getFn, targetMap) => {
      const rows = list.filter(x => x.id !== 'none').map(x => `
        <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;padding:4px 8px;background:#1e293b;border-radius:6px;font-size:11.5px;">
          <span>${x.name}</span>
          <input data-t="${targetMap}" data-id="${x.id}" type="number" value="${getFn(x.id)}" style="width:74px;background:#090d16;color:#fde047;border:1px solid rgba(253,224,71,.35);border-radius:5px;padding:2px 5px;text-align:right;font-weight:700;" />
        </div>`).join('');
      return `<div style="font-weight:800;color:#7dd3fc;margin:8px 0 4px;">${title}</div><div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(230px,1fr));gap:6px;">${rows}</div>`;
    };

    m.innerHTML = `<div class="mui-modal-box">
      <div style="padding:10px 14px;background:#131d31;border-bottom:1px solid rgba(148,163,184,.2);display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;">
        <b style="color:#fde047;">⚙️ CHỈNH ĐIỂM CỤ THỂ TỪNG MÓN</b>
        <div style="display:flex;gap:6px;">
          <button id="peReset">↺ Mặc định</button>
          <button id="peSave" class="primary" style="padding:5px 14px;font-size:12px;">💾 Lưu & Đóng</button>
        </div>
      </div>
      <div style="padding:12px;overflow-y:auto;">
        ${renderRows('⚔️ Vũ Khí', WEAPONS, getWeaponPoints, 'weapons')}
        ${renderRows('🛡️ Giáp (1 mảnh)', ARMORS, getArmorPiecePoints, 'armors')}
        ${renderRows('✨ Kỹ Năng', SKILLS, getSkillPoints, 'skills')}
      </div>
    </div>`;
    m.style.display = 'flex';

    m.querySelector('#peReset').onclick = () => {
      if (!confirm('Đặt lại toàn bộ điểm về mặc định?')) return;
      CUSTOM_POINTS.weapons = {}; CUSTOM_POINTS.armors = {}; CUSTOM_POINTS.skills = {};
      saveCustomPoints(); m.style.display = 'none'; this.render();
    };
    m.querySelector('#peSave').onclick = () => {
      m.querySelectorAll('input[data-t]').forEach(inp => {
        CUSTOM_POINTS[inp.dataset.t][inp.dataset.id] = Number(inp.value) || 0;
      });
      saveCustomPoints(); m.style.display = 'none'; this.render();
    };
  },

  bindDrawer() {
    const btn = $('btnMenuDrawer');
    const drw = $('menuDrawer');
    if (this._drawerBound || !btn || !drw) return;
    this._drawerBound = true;

    const placeDrawer = () => {
      const r = btn.getBoundingClientRect();
      drw.style.top = (r.bottom + 6) + 'px';
      drw.style.left = Math.max(8, Math.min(r.left, window.innerWidth - drw.offsetWidth - 8)) + 'px';
    };

    btn.onclick = e => {
      e.stopPropagation();
      drw.classList.toggle('hidden');
      if (!drw.classList.contains('hidden')) placeDrawer();
    };
    drw.addEventListener('pointerdown', e => e.stopPropagation());
    document.addEventListener('pointerdown', e => {
      if (!drw.classList.contains('hidden') && e.target !== btn && !btn.contains(e.target) && !drw.contains(e.target)) {
        drw.classList.add('hidden');
      }
    });

    if ($('mdBtnHome')) {
      $('mdBtnHome').onclick = () => {
        drw.classList.add('hidden');
        menuOverlay.classList.add('hidden');
        if (typeof window.syncStartUI === 'function') window.syncStartUI();
        if ($('startOverlay')) $('startOverlay').classList.remove('hidden');
      };
    }
    if ($('mdBtnDev')) {
      $('mdBtnDev').onclick = () => {
        drw.classList.add('hidden');
        ModeManager.exit();
        this.render();
      };
    }
    if ($('mdBtnTower')) {
      $('mdBtnTower').onclick = () => {
        drw.classList.add('hidden');
        ModeManager.enter('tower', { floor: TowerMode.currentFloor });
        this.render();
      };
    }
    if ($('mdBtnPts')) {
      $('mdBtnPts').onclick = () => {
        drw.classList.add('hidden');
        this.openPointEditor();
      };
    }
    if ($('mdBtnFloorTools')) {
      $('mdBtnFloorTools').onclick = () => {
        drw.classList.add('hidden');
        this.showFloorTools = !this.showFloorTools;
        this.render();
      };
    }
    if ($('btnMenuRandAll')) {
      $('btnMenuRandAll').addEventListener('click', () => drw.classList.add('hidden'));
    }
    if ($('btnCloseMenu')) {
      $('btnCloseMenu').addEventListener('click', () => drw.classList.add('hidden'));
    }
    if ($('btnStart')) {
      $('btnStart').addEventListener('click', () => drw.classList.add('hidden'));
    }
    if ($('selMap')) {
      $('selMap').addEventListener('change', () => this.syncHeader(typeof TowerMode !== 'undefined' && TowerMode.active));
    }
  },

  syncHeader(isTower) {
    this.bindDrawer();
    const tag = $('menuModeTag');
    if (tag) {
      tag.textContent = isTower ? `· Leo Tháp (${TowerMode.currentFloor}/100)` : '· Xưởng Tướng';
      tag.classList.toggle('tower', isTower);
    }
    if ($('mdBtnDev')) $('mdBtnDev').classList.toggle('on', !isTower);
    if ($('mdBtnTower')) $('mdBtnTower').classList.toggle('on', isTower);
    if ($('lblSelCount')) $('lblSelCount').style.display = isTower ? 'none' : '';
    if ($('mdDevTools')) $('mdDevTools').style.display = isTower ? 'none' : '';
    if ($('lblBossToggle')) $('lblBossToggle').style.display = !isTower && matchConfig.mapId === 'bossArena' ? '' : 'none';
    if ($('mdBtnFloorTools')) $('mdBtnFloorTools').classList.toggle('active', this.showFloorTools);

    const qa = $('menuQuickActions');
    if (!qa) return;
    qa.innerHTML = '';

    if (isTower) {
      const fSel = document.createElement('select');
      for (let i = 1; i <= TowerMode.maxUnlocked; i++) {
        const o = document.createElement('option');
        o.value = String(i);
        o.textContent = `T${i}/100${TowerMode.customFloors[i] ? ' ★' : ''}`;
        if (i === TowerMode.currentFloor) o.selected = true;
        fSel.appendChild(o);
      }
      fSel.onchange = () => {
        TowerMode.prepareFloor(Number(fSel.value));
        this.editFloorNum = Number(fSel.value);
        this.render();
      };
      const bZero = document.createElement('button');
      bZero.textContent = '↺ 0đ';
      bZero.title = 'Đặt lại nhân vật về 0đ';
      bZero.onclick = () => {
        const nm = fighterConfigs[0].name, ci = fighterConfigs[0].colorIdx;
        fighterConfigs[0] = TowerMode.zeroCfg(nm);
        fighterConfigs[0].colorIdx = ci;
        saveLastConfigs(); this.render();
      };
      qa.append(fSel, bZero);
    } else {
      const qMap = document.createElement('select');
      if ($('selMap')) qMap.innerHTML = $('selMap').innerHTML;
      qMap.value = matchConfig.mapId;
      qMap.title = 'Đổi nhanh bản đồ';
      qMap.onchange = () => {
        matchConfig.mapId = qMap.value;
        if ($('selMap')) $('selMap').value = qMap.value;
        saveLastConfigs();
        this.syncHeader(false);
      };
      let bBoss = null;
      if (matchConfig.mapId === 'bossArena') {
        bBoss = document.createElement('button');
        const on = matchConfig.spawnBoss !== false;
        bBoss.className = on ? 'active' : '';
        bBoss.textContent = on ? '🥚 Boss: BẬT' : '🥚 Boss: TẮT';
        bBoss.onclick = () => {
          matchConfig.spawnBoss = !on;
          if ($('chkBoss')) $('chkBoss').checked = matchConfig.spawnBoss;
          saveLastConfigs();
          this.syncHeader(false);
        };
      }
      const qRand = document.createElement('button');
      qRand.className = 'random-btn';
      qRand.textContent = '🎲';
      qRand.title = 'Random tất cả';
      qRand.onclick = () => { randAll(); saveLastConfigs(); this.render(); };
      if (bBoss) qa.append(qMap, bBoss, qRand);
      else qa.append(qMap, qRand);
    }
  },

  render() {
    this._previews = [];
    this.ensureStyle();
    const prevScroll = menuBody.scrollTop;
    const cardScrolls = Array.from(document.querySelectorAll('.mui-scroll-body')).map(el => el.scrollTop);
    const chipScrolls = Array.from(document.querySelectorAll('.mui-chips-box')).map(el => ({
      cardIndex: Array.from(el.closest('.mui-layout').children).indexOf(el.closest('.mui-card')),
      scrollTop: el.scrollTop,
    }));
    const isTower = typeof TowerMode !== 'undefined' && TowerMode.active;
    if (isTower && !TowerMode.floorEnemies.length) TowerMode.prepareFloor(TowerMode.currentFloor);
    const cardCount = isTower ? (1 + TowerMode.floorEnemies.length) : matchConfig.count;
    const savedMap = typeof getSavedPresets === 'function' ? getSavedPresets() : {};
    this.syncHeader(isTower);

    fighterCards.innerHTML = '';

    let floorToolBar = null;
    if (!isTower && this.showFloorTools) {
      floorToolBar = document.createElement('div');
      floorToolBar.className = 'mui-floortools';
      const fSel = document.createElement('select');
      fSel.innerHTML = Array.from({ length: 100 }, (_, i) => `<option value="${i + 1}" ${this.editFloorNum === i + 1 ? 'selected' : ''}>Tầng ${i + 1}${TowerMode.customFloors[i + 1] ? ' ★' : ''}</option>`).join('');
      const curCustom = TowerMode.customFloors[this.editFloorNum];
      const budgetInp = document.createElement('input');
      budgetInp.type = 'number'; budgetInp.min = 0;
      budgetInp.value = curCustom && curCustom.budget !== undefined ? curCustom.budget : TowerMode.getFloorBudget(this.editFloorNum);
      budgetInp.style.cssText = 'width:82px;background:#090d16;color:#fde047;border:1px solid rgba(253,224,71,.4);border-radius:6px;padding:4px 6px;font-weight:800;text-align:right;';

      const loadFloorData = floor => {
        this.editFloorNum = floor;
        const data = TowerMode.loadFloorForEdit(floor);
        budgetInp.value = data.budget;
        matchConfig.count = 1 + data.enemies.length;
        if ($('selCount')) $('selCount').value = String(matchConfig.count);
        for (let i = 0; i < data.enemies.length; i++) {
          fighterConfigs[i + 1] = JSON.parse(JSON.stringify(data.enemies[i]));
        }
        saveLastConfigs(); this.render();
      };
      fSel.onchange = () => loadFloorData(Number(fSel.value));

      const enemyCountSel = document.createElement('select');
      for (let n = 1; n <= 3; n++) {
        const opt = document.createElement('option');
        opt.value = String(n); opt.textContent = `${n} Địch`;
        enemyCountSel.appendChild(opt);
      }
      enemyCountSel.value = String(clamp(matchConfig.count - 1, 1, 3));
      enemyCountSel.onchange = () => {
        matchConfig.count = 1 + Number(enemyCountSel.value);
        if ($('selCount')) $('selCount').value = String(matchConfig.count);
        saveLastConfigs(); this.render();
      };

      const lblLim = document.createElement('label');
      lblLim.className = 'ctrl'; lblLim.textContent = 'Giới hạn Đ: '; lblLim.appendChild(budgetInp);

      const bLoadF = document.createElement('button'); bLoadF.textContent = '📥 Nạp';
      bLoadF.onclick = () => loadFloorData(this.editFloorNum);
      const bSaveF = document.createElement('button'); bSaveF.textContent = '💾 Lưu Tầng';
      bSaveF.onclick = () => {
        const ens = fighterConfigs.slice(1, matchConfig.count);
        const lim = Math.max(0, Number(budgetInp.value) || 0);
        TowerMode.setCustomFloor(this.editFloorNum, ens, lim);
        TowerMode.currentFloor = this.editFloorNum;
        TowerMode.save();
        alert(`Đã lưu Tầng ${this.editFloorNum}!\n• Giới hạn: ${lim}đ · Địch: ${ens.length}`);
        this.render();
      };
      const bResetF = document.createElement('button'); bResetF.textContent = '🗑️ Reset';
      bResetF.onclick = () => {
        if (!confirm(`Xóa cấu hình tự tạo Tầng ${this.editFloorNum}?`)) return;
        TowerMode.clearCustomFloor(this.editFloorNum);
        loadFloorData(this.editFloorNum);
      };
      const bExpF = document.createElement('button'); bExpF.textContent = '⭳ Xuất File';
      bExpF.onclick = () => TowerMode.exportTowerFile();
      floorToolBar.append(fSel, enemyCountSel, lblLim, bLoadF, bSaveF, bResetF, bExpF);
    }

    if (floorToolBar) {
      const topSticky = document.createElement('div');
      topSticky.className = 'mui-top-sticky';
      topSticky.appendChild(floorToolBar);
      fighterCards.appendChild(topSticky);
    }

    // 3. Lưới các thẻ nhân vật
    const grid = document.createElement('div');
    grid.className = 'mui-layout cols-' + clamp(cardCount, 2, 4);
    fighterCards.appendChild(grid);

    for (let i = 0; i < cardCount; i++) {
      if (isTower && i >= 1) {
        const enemyCfg = TowerMode.floorEnemies[i - 1];
        const ePts = calcConfigPoints(enemyCfg);
        const fog = document.createElement('div');
        fog.className = 'mui-tower-fog';
        fog.innerHTML = `
          <div style="font-size:32px;margin-bottom:6px;">🗼❓</div>
          <div style="font-size:14px;font-weight:900;color:#fde047;">ĐỊCH ${i} / ${TowerMode.floorEnemies.length}</div>
          <div style="font-size:12px;margin:4px 0;color:#cbd5e1;">Tầng ${TowerMode.currentFloor}/100</div>
          <div class="mui-pts-pill" style="margin-top:6px;">Điểm: ${ePts}đ</div>
          <div style="font-size:10.5px;margin-top:10px;color:#64748b;">Trang bị &amp; kỹ năng bị ẩn</div>
        `;
        grid.appendChild(fog);
        continue;
      }

      const cfg = fighterConfigs[i];
      const [lbl, bg, fg, score] = powerBadge(cfg);
      const col = COLORS[cfg.colorIdx];
      const overBudget = isTower && score > TowerMode.floorBudget;
      const curTab = this.cardTabs[i] || 'equip';

      const card = document.createElement('div');
      card.className = 'mui-card';
      card.style.borderTop = `3px solid ${col.main}`;

      // Sticky Header của thẻ
      const top = document.createElement('div');
      top.className = 'mui-sticky-top';
      const bEl = document.createElement('span');
      bEl.className = 'rarity-badge';
      bEl.style.background = bg; bEl.style.color = fg; bEl.textContent = lbl;

      const ptsEl = document.createElement('span');
      ptsEl.className = 'mui-pts-pill' + (overBudget ? ' over' : '');
      ptsEl.textContent = isTower ? `${score} / ${TowerMode.floorBudget}đ` : `${score}đ`;

      const pvCanvas = document.createElement('canvas');
      pvCanvas.width = 180; pvCanvas.height = 136;

      const updScore = () => {
        const [l, b, f, sc] = powerBadge(cfg);
        bEl.textContent = l; bEl.style.background = b; bEl.style.color = f;
        ptsEl.textContent = isTower ? `${sc} / ${TowerMode.floorBudget}đ` : `${sc}đ`;
        ptsEl.classList.toggle('over', isTower && sc > TowerMode.floorBudget);
        this.drawStickmanPreview(pvCanvas, cfg, i === 0 ? 1 : -1);
      };

      const act = document.createElement('div');
      act.style.cssText = 'display:flex;gap:3px;align-items:center;flex-wrap:wrap;';
      if (!isTower) {
        const cB = document.createElement('button'); cB.className = 'mini-btn'; cB.textContent = 'Copy';
        cB.onclick = () => { copiedBuild = JSON.parse(JSON.stringify(cfg)); this.render(); };
        const pB = document.createElement('button'); pB.className = 'mini-btn'; pB.textContent = 'Paste'; pB.disabled = !copiedBuild;
        pB.onclick = () => {
          if (!copiedBuild) return;
          const kn = cfg.name, kc = cfg.colorIdx;
          Object.assign(cfg, JSON.parse(JSON.stringify(copiedBuild)));
          cfg.name = kn; cfg.colorIdx = kc; saveLastConfigs(); this.render();
        };
        const zB = document.createElement('button'); zB.className = 'mini-btn'; zB.textContent = '0đ';
        zB.onclick = () => {
          STAT_DEFS.forEach(d => cfg.stats[d.key] = d.min);
          cfg.style = 'ninjutsu'; cfg.personality = 'timid'; cfg.weapon = 'none'; cfg.skills = [];
          applyArmorSet(cfg, 'none'); saveLastConfigs(); this.render();
        };
        const mB = document.createElement('button'); mB.className = 'mini-btn'; mB.textContent = 'MAX';
        mB.onclick = () => { STAT_DEFS.forEach(d => cfg.stats[d.key] = d.max); saveLastConfigs(); this.render(); };
        const rB = document.createElement('button'); rB.className = 'mini-btn random-btn'; rB.textContent = '🎲';
        rB.onclick = () => { randCfg(cfg); saveLastConfigs(); this.render(); };
        act.append(cB, pB, zB, mB, rB);
      }
      top.append(bEl, ptsEl, act);
      card.appendChild(top);

      const body = document.createElement('div');
      body.className = 'mui-scroll-body';

      // Khối Preview Stickman + Tên + Màu (luôn hiện phía trên 3 tab)
      const hero = document.createElement('div');
      hero.className = 'mui-hero';
      const pvBox = document.createElement('div');
      pvBox.className = 'mui-preview-box';
      pvBox.appendChild(pvCanvas);
      this.drawStickmanPreview(pvCanvas, cfg, i === 0 ? 1 : -1);
      this._previews.push({ cv: pvCanvas, cfg, facing: i === 0 ? 1 : -1 });

      pvBox.ondragover = e => { e.preventDefault(); pvBox.classList.add('drop-over'); };
      pvBox.ondragleave = () => pvBox.classList.remove('drop-over');
      pvBox.ondrop = e => {
        e.preventDefault(); pvBox.classList.remove('drop-over');
        if (!this.dragPayload) return;
        const { kind, id } = this.dragPayload;
        this.dragPayload = null;
        if (kind === 'skill') {
          const idx = cfg.skills.indexOf(id);
          if (idx >= 0) cfg.skills.splice(idx, 1);
          else {
            if ((DEATH_EXCL.includes(id) && cfg.skills.some(s => DEATH_EXCL.includes(s))) ||
                (PET_EXCL.includes(id) && cfg.skills.some(s => PET_EXCL.includes(s))) ||
                (typeof WOLF_EXCL !== 'undefined' && WOLF_EXCL.includes(id) && cfg.skills.some(s => WOLF_EXCL.includes(s))) ||
                (id === 'stealArmor' && cfg.skills.includes('plantMan')) ||
                (id === 'plantMan' && cfg.skills.includes('stealArmor')) ||
                (typeof GOD_SKILLS !== 'undefined' && ((id === 'godSlayer' && (cfg.skills.includes('apostle') || cfg.skills.some(s => GOD_SKILLS.includes(s)))) || ((id === 'apostle' || GOD_SKILLS.includes(id)) && cfg.skills.includes('godSlayer'))))) return;
            if (id === 'plantMan') applyArmorSet(cfg, 'none');
            cfg.skills.push(id);
          }
        } else if (kind === 'weapon') cfg.weapon = id;
        saveLastConfigs(); this.render();
      };

      const infoCol = document.createElement('div');
      infoCol.style.cssText = 'display:flex;flex-direction:column;gap:6px;';
      const nameInp = document.createElement('input');
      nameInp.type = 'text'; nameInp.value = cfg.name; nameInp.maxLength = 16;
      nameInp.oninput = () => { cfg.name = nameInp.value || `P${i + 1}`; saveLastConfigs(); };

      const swRow = document.createElement('div'); swRow.className = 'swatch-row';
      COLORS.forEach((c, ci) => {
        const sw = document.createElement('div');
        sw.className = 'swatch' + (ci === cfg.colorIdx ? ' sel' : '');
        sw.style.background = c.main;
        sw.onclick = () => { cfg.colorIdx = ci; saveLastConfigs(); this.render(); };
        swRow.appendChild(sw);
      });

      // Chọn nhanh Preset cá nhân
      const presRow = document.createElement('div');
      presRow.style.cssText = 'display:flex;gap:4px;align-items:center;';
      const sPr = document.createElement('select');
      const savedKeys = Object.keys(savedMap);
      const placeholder = document.createElement('option');
      placeholder.value = '';
      placeholder.textContent = '— Preset đã lưu —';
      sPr.appendChild(placeholder);
      if (savedKeys.length) {
        for (const key of savedKeys) {
          const option = document.createElement('option');
          option.value = '__ls:' + key;
          option.textContent = key;
          option.selected = cfg.presetKey === option.value;
          sPr.appendChild(option);
        }
      } else {
        const emptyOption = document.createElement('option');
        emptyOption.value = '';
        emptyOption.disabled = true;
        emptyOption.textContent = '(Chưa có preset)';
        sPr.appendChild(emptyOption);
      }
      sPr.onchange = () => {
        if (!sPr.value.startsWith('__ls:')) return;
        const sp = savedMap[sPr.value.slice(5)]; if (!sp) return;
        const kc = cfg.colorIdx;
        Object.assign(cfg, JSON.parse(JSON.stringify(sp)));
        cfg.stats = Object.assign(defStats(), cfg.stats || {});
        cfg.colorIdx = kc; cfg.presetKey = sPr.value;
        saveLastConfigs(); this.render();
      };
      const sSave = document.createElement('button'); sSave.className = 'mini-btn'; sSave.textContent = '💾'; sSave.title = 'Lưu Preset';
      sSave.onclick = () => {
        const nm = prompt('Tên Preset:', cfg.name || 'Custom');
        if (!nm || !nm.trim()) return;
        const key = nm.trim(), custom = getSavedPresets();
        custom[key] = JSON.parse(JSON.stringify(cfg));
        try { localStorage.setItem(LS_PRESETS_KEY, JSON.stringify(custom)); } catch (_) {}
        cfg.presetKey = '__ls:' + key; saveLastConfigs(); this.render();
      };
      const sDelete = document.createElement('button');
      sDelete.className = 'mini-btn';
      sDelete.textContent = '🗑️';
      sDelete.title = 'Xóa Preset';
      sDelete.onclick = () => {
        if (!sPr.value.startsWith('__ls:')) return;
        const key = sPr.value.slice(5);
        const custom = getSavedPresets();
        if (!Object.prototype.hasOwnProperty.call(custom, key) || !confirm(`Xóa Preset "${key}"?`)) return;
        delete custom[key];
        try { localStorage.setItem(LS_PRESETS_KEY, JSON.stringify(custom)); } catch (_) {}
        if (cfg.presetKey === sPr.value) cfg.presetKey = '';
        saveLastConfigs(); this.render();
      };
      presRow.append(sPr, sSave, sDelete);

      const quickSum = document.createElement('div');
      quickSum.style.cssText = 'font-size:10.5px;color:#94a3b8;line-height:1.35;';
      const curW = WMAP[cfg.weapon] || WMAP.none;
      quickSum.textContent = `⚔️ ${curW.name.split('(')[0].trim()} · ✨ ${cfg.skills.length} skill`;

      infoCol.append(nameInp, swRow, presRow, quickSum);
      hero.append(pvBox, infoCol);
      body.appendChild(hero);

      // Thanh 3 Sub-Tabs gọn gàng trong thẻ
      const tabBar = document.createElement('div');
      tabBar.className = 'mui-tabs';
      [
        ['equip', '⚔️ Trang Bị'],
        ['skills', `✨ Kỹ Năng (${cfg.skills.length})`],
        ['stats', '📊 Chỉ Số'],
      ].forEach(([tid, tlbl]) => {
        const tb = document.createElement('button');
        tb.className = 'mui-tab' + (curTab === tid ? ' on' : '');
        tb.textContent = tlbl;
        tb.onclick = () => { this._justSwitchedTab = i; this.cardTabs[i] = tid; this.render(); };
        tabBar.appendChild(tb);
      });
      body.appendChild(tabBar);

      const pane = document.createElement('div');
      pane.className = 'mui-tab-pane' + (this._justSwitchedTab === i ? ' anim' : '');
      body.appendChild(pane);

      const isPlant = cfg.skills.includes('plantMan');

      if (curTab === 'equip') {
        const sSt = document.createElement('select');
        MARTIAL_STYLES.forEach(ms => {
          const o = document.createElement('option');
          o.value = ms.id; o.textContent = `Võ: ${ms.name} (+${getStylePoints(ms.id)}đ)`;
          if (ms.id === cfg.style) o.selected = true; sSt.appendChild(o);
        });
        sSt.onchange = () => { cfg.style = sSt.value; updScore(); saveLastConfigs(); };
        this.bindTooltip(sSt, () => ({ title: 'Võ: ' + (MARTIAL_STYLES.find(m => m.id === cfg.style) || {}).name, pts: getStylePoints(cfg.style) }));

        const sPers = document.createElement('select');
        PERSONALITIES.forEach(ps => {
          const o = document.createElement('option');
          o.value = ps.id; o.textContent = `Tính cách: ${ps.name} (+${getPersonalityPoints(ps.id)}đ)`;
          if (ps.id === (cfg.personality || 'balanced')) o.selected = true; sPers.appendChild(o);
        });
        const pDesc = document.createElement('div');
        pDesc.className = 'personality-desc';
        pDesc.textContent = (PMAP[cfg.personality || 'balanced'] || PMAP.balanced).desc;
        sPers.onchange = () => { cfg.personality = sPers.value; pDesc.textContent = (PMAP[cfg.personality] || PMAP.balanced).desc; updScore(); saveLastConfigs(); };

        const sWep = document.createElement('select');
        WEAPONS.forEach(w => {
          const ban = isTower && TOWER_BANNED_WEAPONS.includes(w.id);
          const o = document.createElement('option');
          o.value = w.id; o.disabled = ban;
          o.textContent = `${w.divine ? '✦ ' : '⚔️ '}${w.name} (${getWeaponPoints(w.id)}đ)${ban ? ' [CẤM]' : ''}`;
          if (w.id === cfg.weapon) o.selected = true; sWep.appendChild(o);
        });
        sWep.onchange = () => { cfg.weapon = sWep.value; updScore(); saveLastConfigs(); };
        this.bindTooltip(sWep, () => {
          const w = WMAP[cfg.weapon] || WMAP.none;
          return { title: w.name, pts: getWeaponPoints(w.id), extra: TOWER_BANNED_WEAPONS.includes(w.id) ? 'Bị cấm trong Leo Tháp' : `Loại: ${w.type}` };
        });

        const sArm = document.createElement('select');
        sArm.disabled = isPlant;
        const mixO = document.createElement('option'); mixO.value = 'mixed'; mixO.textContent = '🛡️ Giáp: — Mix lẻ —';
        if (cfg.armorSet === 'mixed') mixO.selected = true; sArm.appendChild(mixO);
        ARMORS.forEach(a => {
          const o = document.createElement('option');
          o.value = a.id; o.textContent = `🛡️ ${a.name} (${getArmorPiecePoints(a.id)}đ/mảnh)`;
          if (a.id === cfg.armorSet) o.selected = true; sArm.appendChild(o);
        });
        sArm.onchange = () => { if (sArm.value !== 'mixed') { applyArmorSet(cfg, sArm.value); saveLastConfigs(); this.render(); } };

        pane.append(sSt, sPers, pDesc, sWep, sArm);

        const armDet = document.createElement('details');
        armDet.className = 'adv';
        armDet.innerHTML = '<summary>Mix giáp 6 bộ phận</summary>';
        const armGrid = document.createElement('div'); armGrid.className = 'armor-grid adv-body';
        PART_KEYS.forEach(pk => {
          const l = document.createElement('span'); l.textContent = PART_LABELS[pk];
          const sp = document.createElement('select'); sp.disabled = isPlant;
          ARMORS.forEach(a => {
            if (a.id !== 'none' && !a.parts.includes(pk)) return;
            const o = document.createElement('option'); o.value = a.id;
            o.textContent = `${a.name} (${getArmorPiecePoints(a.id)}đ)`;
            if (cfg.armors[pk] === a.id) o.selected = true; sp.appendChild(o);
          });
          sp.onchange = () => { cfg.armors[pk] = sp.value; cfg.armorSet = 'mixed'; sArm.value = 'mixed'; updScore(); saveLastConfigs(); };
          armGrid.append(l, sp);
        });
        armDet.appendChild(armGrid);
        pane.appendChild(armDet);
      } else if (curTab === 'skills') {
        const curGroup = this.cardGroups[i] || 'basic';
        const gInfo = SKILL_GROUPS.find(g => g.id === curGroup) || SKILL_GROUPS[0];
        const catWrap = document.createElement('div');
        catWrap.className = 'mui-catwrap in-card';
        const arrL = document.createElement('button'); arrL.className = 'mui-catarr'; arrL.textContent = '◀';
        const arrR = document.createElement('button'); arrR.className = 'mui-catarr'; arrR.textContent = '▶';
        const catBar = document.createElement('div');
        catBar.className = 'mui-catbar';
        catBar.dataset.card = String(i);

        catBar.addEventListener('pointerdown', e => {
          const st = this._catDrag; st.moved = false;
          if (e.pointerType === 'touch' || e.button !== 0) return;
          st.on = true; st.bar = catBar; st.cardIdx = i; st.startX = e.clientX; st.startScroll = catBar.scrollLeft;
        });
        catBar.addEventListener('wheel', e => {
          if (Math.abs(e.deltaY) > Math.abs(e.deltaX)) {
            e.preventDefault(); catBar.scrollLeft += e.deltaY; this._cardCatScrolls[i] = catBar.scrollLeft;
          }
        }, { passive: false });
        catBar.addEventListener('scroll', () => { this._cardCatScrolls[i] = catBar.scrollLeft; });
        arrL.onclick = () => catBar.scrollBy({ left: -160, behavior: 'smooth' });
        arrR.onclick = () => catBar.scrollBy({ left: 160, behavior: 'smooth' });

        SKILL_GROUPS.forEach(g => {
          const b = document.createElement('button');
          b.className = 'mui-cat' + (curGroup === g.id ? ' on' : '');
          b.textContent = `${g.icon} ${g.name}`;
          b.onclick = e => {
            if (this._catDrag.moved && e.detail !== 0) { this._catDrag.moved = false; return; }
            this._cardCatScrolls[i] = catBar.scrollLeft;
            this.cardGroups[i] = g.id;
            this.render();
          };
          catBar.appendChild(b);
        });
        catWrap.append(arrL, catBar, arrR);

        const skTools = document.createElement('div');
        skTools.style.cssText = 'display:flex;gap:4px;align-items:center;';
        const searchInp = document.createElement('input');
        searchInp.type = 'search'; searchInp.placeholder = '🔍 Tìm kỹ năng (tất cả nhóm)...';
        searchInp.value = this.cardSearch[i] || '';
        const clrBtn = document.createElement('button');
        clrBtn.className = 'mini-btn'; clrBtn.textContent = 'Bỏ hết';
        clrBtn.onclick = () => { cfg.skills = []; saveLastConfigs(); this.render(); };
        skTools.append(searchInp, clrBtn);

        const chipWrap = document.createElement('div');
        chipWrap.className = 'mui-chips-box';
        const drawChips = () => {
          chipWrap.innerHTML = '';
          const q = (this.cardSearch[i] || '').trim().toLowerCase();
          const activeDeath = cfg.skills.find(id => DEATH_EXCL.includes(id));
          const activePet = cfg.skills.find(id => PET_EXCL.includes(id));
          const activeWolf = typeof WOLF_EXCL !== 'undefined' ? cfg.skills.find(id => WOLF_EXCL.includes(id)) : null;
          const hasGodSlayer = cfg.skills.includes('godSlayer');
          const hasGodOrApostle = typeof GOD_SKILLS !== 'undefined' && (cfg.skills.includes('apostle') || cfg.skills.some(id => GOD_SKILLS.includes(id)));

          SKILLS.filter(s => q ? (s.name.toLowerCase().includes(q) || s.id.toLowerCase().includes(q)) : getSkillGroup(s) === curGroup).forEach(s => {
            const on = cfg.skills.includes(s.id);
            const slayerLocked = !on && typeof GOD_SKILLS !== 'undefined' && (
              (s.id === 'godSlayer' && hasGodOrApostle) ||
              ((s.id === 'apostle' || GOD_SKILLS.includes(s.id)) && hasGodSlayer)
            );
            const locked = !on && (
              slayerLocked ||
              ((s.id === 'stealArmor' && cfg.skills.includes('plantMan')) ||
                (s.id === 'plantMan' && cfg.skills.includes('stealArmor'))) ||
              (DEATH_EXCL.includes(s.id) && activeDeath) ||
              (PET_EXCL.includes(s.id) && activePet) ||
              (activeWolf && typeof WOLF_EXCL !== 'undefined' && WOLF_EXCL.includes(s.id))
            );
            const ch = document.createElement('span');
            ch.className = 'mui-chip' + (on ? ' on' : '') + (locked ? ' locked' : '');
            ch.textContent = s.name.split('(')[0].trim();
            ch.draggable = !locked;
            ch.ondragstart = () => { this.dragPayload = { kind: 'skill', id: s.id }; };
            ch.onclick = () => {
              if (locked) return;
              const idx = cfg.skills.indexOf(s.id);
              if (idx >= 0) cfg.skills.splice(idx, 1);
              else { if (s.id === 'plantMan') applyArmorSet(cfg, 'none'); cfg.skills.push(s.id); }
              saveLastConfigs(); this.render();
            };
            this.bindTooltip(ch, () => ({
              title: s.name,
              pts: getSkillPoints(s.id),
              extra: s.passive ? 'Nội tại / Tự kích hoạt' : `MP: ${s.mp} · Hồi: ${s.cd}s`,
            }));
            chipWrap.appendChild(ch);
          });
        };
        searchInp.oninput = () => { this.cardSearch[i] = searchInp.value; drawChips(); };
        drawChips();

        const hint = document.createElement('div');
        hint.style.cssText = 'font-size:10.5px;color:#7dd3fc;';
        hint.textContent = `${gInfo.icon} Nhóm "${gInfo.name}"`;
        pane.append(catWrap, skTools, hint, chipWrap);
      } else {
        const mkRow = d => {
          const row = document.createElement('div'); row.className = 'stat-row';
          const l = document.createElement('span'); l.textContent = d.label;
          const inp = document.createElement('input');
          inp.type = 'range'; inp.min = d.min; inp.max = d.max; inp.step = d.step; inp.value = cfg.stats[d.key];
          const num = document.createElement('input');
          num.type = 'number'; num.min = d.min; num.max = d.max; num.step = d.step; num.value = cfg.stats[d.key];
          num.style.cssText = 'width:54px;background:#0b111c;color:#e2e8f0;border:1px solid rgba(148,163,184,.28);border-radius:4px;text-align:right;font-size:11px;font-weight:600;';
          inp.oninput = () => { cfg.stats[d.key] = Number(inp.value); num.value = inp.value; updScore(); saveLastConfigs(); };
          num.oninput = () => {
            const v = Number(num.value); if (isNaN(v)) return;
            cfg.stats[d.key] = clamp(v, d.min, d.max); inp.value = cfg.stats[d.key]; updScore(); saveLastConfigs();
          };
          row.append(l, inp, num);
          return row;
        };

        STAT_DEFS.filter(d => d.basic).forEach(d => pane.appendChild(mkRow(d)));
        const advStats = STAT_DEFS.filter(d => !d.basic);
        const adv = document.createElement('details');
        adv.className = 'adv'; adv.open = true;
        adv.innerHTML = `<summary>Chỉ số nâng cao (${advStats.length})</summary>`;
        const ab = document.createElement('div'); ab.className = 'adv-body';
        advStats.forEach(d => ab.appendChild(mkRow(d)));
        adv.appendChild(ab);
        pane.appendChild(adv);
      }

      card.appendChild(body);
      grid.appendChild(card);
    }

    const btnStart = $('btnStart');
    if (btnStart) {
      btnStart.textContent = isTower ? `🗼 VÀO TẦNG ${TowerMode.currentFloor}!` : '▶ VÀO TRẬN!';
    }
    this._justSwitchedTab = -1;
    menuBody.scrollTop = prevScroll;
    document.querySelectorAll('.mui-scroll-body').forEach((el, idx) => {
      if (cardScrolls[idx]) el.scrollTop = cardScrolls[idx];
    });
    document.querySelectorAll('.mui-chips-box').forEach(el => {
      const cardIndex = Array.from(el.closest('.mui-layout').children).indexOf(el.closest('.mui-card'));
      const saved = chipScrolls.find(item => item.cardIndex === cardIndex);
      if (saved) el.scrollTop = saved.scrollTop;
    });
    document.querySelectorAll('.mui-catbar').forEach(el => {
      const ci = Number(el.dataset.card);
      if (this._cardCatScrolls[ci]) el.scrollLeft = this._cardCatScrolls[ci];
    });
    this.startPreviewLoop();
  },
};
