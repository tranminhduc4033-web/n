'use strict';

// ==========================================================
// MAIN.JS - ĐIỀU KHIỂN GIAO DIỆN, LOCALSTORAGE, QUAY PHIM, CHUỘT & VÒNG LẶP GAME (v13)
// ==========================================================

const $ = id => document.getElementById(id);
const menuOverlay = $('menuOverlay');
const menuBody = $('menuBody');
const fighterCards = $('fighterCards');
const settingsPopover = $('settingsPopover');

const LS_PRESETS_KEY = 'stickman_v13_presets';
const LS_CONFIGS_KEY = 'stickman_v13_configs';
const LS_MATCH_KEY = 'stickman_v13_match';

function getSavedPresets() {
  try { return JSON.parse(localStorage.getItem(LS_PRESETS_KEY) || '{}') || {}; }
  catch (_) { return {}; }
}

function saveLastConfigs() {
  if (ModeManager.shouldSkipSaveConfigs()) return;
  try {
    localStorage.setItem(LS_CONFIGS_KEY, JSON.stringify(fighterConfigs));
    localStorage.setItem(LS_MATCH_KEY, JSON.stringify(matchConfig));
  } catch (_) {}
}

function loadLastConfigs() {
  try {
    const fc = JSON.parse(localStorage.getItem(LS_CONFIGS_KEY) || 'null');
    const mc = JSON.parse(localStorage.getItem(LS_MATCH_KEY) || 'null');
    if (Array.isArray(fc) && fc.length === 4) {
      fighterConfigs = fc.map(c => {
        const merged = Object.assign(defStats(), c.stats || {});
        delete merged.stamina;
        delete merged.staminaRegen;
        c.stats = merged;
        if (!Array.isArray(c.skills)) c.skills = [];
        if (c.presetKey && !c.presetKey.startsWith('__ls:')) c.presetKey = '';
        return c;
      });
    }
    if (mc && typeof mc === 'object') Object.assign(matchConfig, mc);
    if ($('selCount')) $('selCount').value = String(matchConfig.count);
    if ($('selMap')) $('selMap').value = matchConfig.mapId;
    if ($('chkDrops')) $('chkDrops').checked = !!matchConfig.dropWeapons;
    if ($('chkAutoRematch')) $('chkAutoRematch').checked = !!matchConfig.autoRematch;
    if ($('chkBoss')) $('chkBoss').checked = matchConfig.spawnBoss !== false;
  } catch (_) {}
}

let isRecording = false;
let mediaRecorder = null;
let recordedChunks = [];
let recStartTime = 0;
let recTimerId = null;

function updateToggleBtn(id, on, onTxt = 'BẬT', offTxt = 'TẮT') {
  const el = $(id);
  if (!el) return;
  el.classList.toggle('active', on);
  const b = el.querySelector('b');
  if (b) b.textContent = on ? onTxt : offTxt;
}

const btnFs = $('btnFullscreen');
if (btnFs) {
  btnFs.onclick = async () => {
    try {
      if (!document.fullscreenElement && !document.webkitFullscreenElement) {
        const docEl = document.documentElement;
        if (docEl.requestFullscreen) await docEl.requestFullscreen();
        else if (docEl.webkitRequestFullscreen) await docEl.webkitRequestFullscreen();
        else return;

        if (screen.orientation && screen.orientation.lock) {
          try { await screen.orientation.lock('landscape'); } catch {}
        }
      } else {
        if (document.exitFullscreen) await document.exitFullscreen();
        else if (document.webkitExitFullscreen) await document.webkitExitFullscreen();
      }
      syncFullscreenButton();
    } catch {}
  };
  const syncFullscreenButton = () => {
    const active = document.fullscreenElement || document.webkitFullscreenElement;
    btnFs.textContent = active ? '⛶ Thu nhỏ' : '⛶ Toàn màn hình';
    if (!active && screen.orientation && screen.orientation.unlock) screen.orientation.unlock();
  };
  document.addEventListener('fullscreenchange', syncFullscreenButton);
  document.addEventListener('webkitfullscreenchange', syncFullscreenButton);
}

$('btnMenu').onclick = () => {
  settingsPopover.classList.add('hidden');
  renderMenu();
  menuOverlay.classList.remove('hidden');
};
$('btnCloseMenu').onclick = () => menuOverlay.classList.add('hidden');
$('btnReset').onclick = () => {
  if (TowerMode.active && TowerMode.inTowerFight) TowerMode.launchFloor();
  else startMatch();
};
$('btnRandAll').onclick = () => {
  if (TowerMode.active && TowerMode.inTowerFight) return;
  randAll(); startMatch();
};
$('btnMenuRandAll').onclick = () => { randAll(); saveLastConfigs(); renderMenu(); };
$('selCount').onchange = e => { matchConfig.count = Number(e.target.value); saveLastConfigs(); renderMenu(); };
$('selMap').onchange = e => { matchConfig.mapId = e.target.value; saveLastConfigs(); if (typeof MenuUI !== 'undefined') MenuUI.syncHeader(typeof TowerMode !== 'undefined' && TowerMode.active); };
$('chkDrops').onchange = e => { matchConfig.dropWeapons = e.target.checked; saveLastConfigs(); };
$('chkAutoRematch').onchange = e => { matchConfig.autoRematch = e.target.checked; saveLastConfigs(); };
if ($('chkBoss')) $('chkBoss').onchange = e => {
  matchConfig.spawnBoss = e.target.checked;
  saveLastConfigs();
  if (typeof MenuUI !== 'undefined') MenuUI.syncHeader(typeof TowerMode !== 'undefined' && TowerMode.active);
};
$('btnStart').onclick = () => {
  if (!ModeManager.onMenuStartButton()) {
    menuOverlay.classList.add('hidden');
    startMatch();
  }
};
$('rngSpeed').oninput = e => {
  simSpeed = Number(e.target.value);
  $('lblSpeed').textContent = simSpeed.toFixed(2).replace(/\.00$/, '.0') + 'x';
};
$('rngSoft').oninput = e => {
  softness = Number(e.target.value);
  $('lblSoft').textContent = softness < 0.7 ? 'Cứng' : (softness < 1.4 ? 'Vừa' : 'Nhão');
};
$('btnSettings').onclick = e => { e.stopPropagation(); settingsPopover.classList.toggle('hidden'); };
document.addEventListener('pointerdown', e => {
  if (soundOn || musicTrackIdx > 0) ensureAudio();
  if (!settingsPopover.classList.contains('hidden') && !settingsPopover.contains(e.target) && e.target !== $('btnSettings') && !$('btnStartSettings')?.contains(e.target)) {
    settingsPopover.classList.add('hidden');
  }
});
document.addEventListener('keydown', () => {
  if (soundOn || musicTrackIdx > 0) ensureAudio();
});
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'visible' && (soundOn || musicTrackIdx > 0)) ensureAudio();
});

$('btnDmg').onclick = () => { showDamage = !showDamage; updateToggleBtn('btnDmg', showDamage); };
$('btnChaos').onclick = () => { chaosMode = !chaosMode; updateToggleBtn('btnChaos', chaosMode, 'Hỗn loạn', 'Vừa'); };
$('btnLowG').onclick = () => { lowGravity = !lowGravity; updateToggleBtn('btnLowG', lowGravity); };
const GFX_NAMES = ['Siêu nhẹ', 'Nhẹ', 'Cao', 'Siêu nét'];
$('btnGfx').onclick = () => {
  gfxLevel = (gfxLevel + 1) % 4;
  lowGfx = gfxLevel <= 1;
  if (gfxLevel === 0) decals.length = 0;
  updateToggleBtn('btnGfx', gfxLevel >= 2, GFX_NAMES[gfxLevel], GFX_NAMES[gfxLevel]);
  resize();
};
$('btnAutoZoom').onclick = () => { autoZoom = !autoZoom; updateToggleBtn('btnAutoZoom', autoZoom); };
$('btnPause').onclick = () => {
  paused = !paused;
  $('btnPause').classList.toggle('active', paused);
  $('btnPause').textContent = paused ? 'Tiếp tục' : 'Tạm dừng';
};

$('btnMusic').onclick = () => {
  cycleMusicTrack();
  if (musicTrackIdx > 0) playSFX('snap');
};

$('btnSound').onclick = () => {
  soundOn = !soundOn;
  if (soundOn) { ensureAudio(); playSFX('snap'); }
  updateToggleBtn('btnSound', soundOn, 'Bật', 'Tắt');
};

function toggleRecord() {
  const btn = $('btnRecord');
  if (isRecording) {
    if (mediaRecorder && mediaRecorder.state !== 'inactive') mediaRecorder.stop();
    return;
  }
  if (!window.MediaRecorder || !canvas.captureStream) {
    alert('Trình duyệt này không hỗ trợ quay WebM từ Canvas!');
    return;
  }
  try {
    const stream = canvas.captureStream(60);
    if (soundOn && audioCtx && audioMasterGain && !audioDest && audioCtx.createMediaStreamDestination) {
      audioDest = audioCtx.createMediaStreamDestination();
      audioMasterGain.connect(audioDest);
    }
    if (soundOn && audioDest && audioDest.stream.getAudioTracks().length) {
      audioDest.stream.getAudioTracks().forEach(t => stream.addTrack(t));
    }
    const mimes = [
  'video/webm;codecs=h264,opus',
  'video/webm;codecs=vp8,opus',
  'video/webm;codecs=vp9,opus',
  'video/webm;codecs=h264',
  'video/webm;codecs=vp8',
  'video/webm;codecs=vp9',
  'video/webm'
];
    const mimeType = mimes.find(m => MediaRecorder.isTypeSupported(m)) || '';
    recordedChunks = [];
    mediaRecorder = mimeType ? new MediaRecorder(stream, { mimeType, videoBitsPerSecond: 12000000 }) : new MediaRecorder(stream);
    mediaRecorder.ondataavailable = e => { if (e.data && e.data.size > 0) recordedChunks.push(e.data); };
    mediaRecorder.onstop = () => {
      isRecording = false; clearInterval(recTimerId);
      btn.classList.remove('recording'); btn.textContent = '● Quay';
      if (recordedChunks.length) {
        const blob = new Blob(recordedChunks, { type: mediaRecorder.mimeType || 'video/webm' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a'); a.href = url; a.download = `stickman-v13-${Date.now()}.webm`;
        document.body.appendChild(a); a.click(); a.remove();
        setTimeout(() => URL.revokeObjectURL(url), 4000);
      }
      recordedChunks = [];
    };
    mediaRecorder.start(200);
    isRecording = true; recStartTime = Date.now();
    btn.classList.add('recording'); btn.textContent = '■ 00:00';
    recTimerId = setInterval(() => {
      const sec = Math.floor((Date.now() - recStartTime) / 1000);
      btn.textContent = `■ ${String(Math.floor(sec / 60)).padStart(2, '0')}:${String(sec % 60).padStart(2, '0')}`;
    }, 500);
  } catch (err) {
    console.error(err);
    alert('Không thể bắt đầu quay video: ' + err.message);
  }
}
$('btnRecord').onclick = toggleRecord;

function randAll() {
  const ms = ['standard', 'empty', 'fan', 'lava', 'narrow', 'ultraNarrow', 'pillars', 'gravityRoom', 'destructible', 'windmill', 'wide15', 'wide'];
  matchConfig.mapId = ms[Math.floor(Math.random() * ms.length)];
  $('selMap').value = matchConfig.mapId;
  for (let i = 0; i < matchConfig.count; i++) randCfg(fighterConfigs[i]);
}

function renderMenu() {
  if (typeof MenuUI !== 'undefined') { MenuUI.render(); return; }
  const prevScroll = menuBody.scrollTop;
  fighterCards.innerHTML = '';
  const cnt = matchConfig.count;
  const savedMap = getSavedPresets();

  for (let i = 0; i < cnt; i++) {
    const cfg = fighterConfigs[i];
    const st = menuCardState[i];
    const [lbl, bg, fg, score] = powerBadge(cfg);
    const col = COLORS[cfg.colorIdx];
    const isPlant = cfg.skills.includes('plantMan');
    const isWolf = cfg.skills.includes('werewolf');
    const activeDeathSkill = cfg.skills.find(id => DEATH_EXCL.includes(id));

    const card = document.createElement('div');
    card.className = 'card';
    card.style.borderTop = `3px solid ${col.main}`;

    const top = document.createElement('div');
    top.className = 'card-top';
    const bEl = document.createElement('span');
    bEl.className = 'rarity-badge';
    bEl.textContent = `${lbl} · ${score}đ`;
    bEl.style.background = bg; bEl.style.color = fg;

    const updB = () => {
      const [l, b, f, sc] = powerBadge(cfg);
      bEl.textContent = `${l} · ${sc}đ`; bEl.style.background = b; bEl.style.color = f;
    };

    const act = document.createElement('div');
    act.className = 'card-actions';
    
    // THÊM NÚT MAX
    const maxBtn = document.createElement('button');
    maxBtn.className = 'mini-btn'; maxBtn.textContent = 'MAX'; maxBtn.title = 'Max kịch trần mọi chỉ số';
    maxBtn.onclick = () => {
      STAT_DEFS.forEach(d => { cfg.stats[d.key] = d.max; });
      saveLastConfigs(); renderMenu();
    };

    // THÊM NÚT MIN
    const minBtn = document.createElement('button');
    minBtn.className = 'mini-btn'; minBtn.textContent = 'MIN'; minBtn.title = 'Min toàn bộ chỉ số';
    minBtn.onclick = () => {
      STAT_DEFS.forEach(d => { cfg.stats[d.key] = d.min; });
      saveLastConfigs(); renderMenu();
    };

    const cBtn = document.createElement('button');
    cBtn.className = 'mini-btn'; cBtn.textContent = 'Copy';
    cBtn.onclick = () => { copiedBuild = JSON.parse(JSON.stringify(cfg)); renderMenu(); };

    const pBtn = document.createElement('button');
    pBtn.className = 'mini-btn'; pBtn.textContent = 'Paste'; pBtn.disabled = !copiedBuild;
    pBtn.onclick = () => {
      if (!copiedBuild) return;
      const kn = cfg.name, kc = cfg.colorIdx;
      Object.assign(cfg, JSON.parse(JSON.stringify(copiedBuild)));
      cfg.name = kn; cfg.colorIdx = kc; saveLastConfigs(); renderMenu();
    };

    const sBtn = document.createElement('button');
    sBtn.className = 'mini-btn'; sBtn.textContent = '💾'; sBtn.title = 'Lưu build vào localStorage';
    sBtn.onclick = () => {
      const nm = prompt('Tên Preset cá nhân:', cfg.name || 'Custom');
      if (!nm || !nm.trim()) return;
      const key = nm.trim();
      const custom = getSavedPresets();
      custom[key] = JSON.parse(JSON.stringify(cfg));
      try { localStorage.setItem(LS_PRESETS_KEY, JSON.stringify(custom)); } catch (_) {}
      cfg.presetKey = '__ls:' + key;
      saveLastConfigs(); renderMenu();
    };

    act.append(maxBtn, minBtn, cBtn, pBtn, sBtn);

    if (cfg.presetKey && cfg.presetKey.startsWith('__ls:')) {
      const lsName = cfg.presetKey.slice(5);
      if (savedMap[lsName]) {
        const dBtn = document.createElement('button');
        dBtn.className = 'mini-btn'; dBtn.textContent = '🗑'; dBtn.title = `Xóa Preset "${lsName}"`;
        dBtn.onclick = () => {
          if (!confirm(`Xóa Preset đã lưu "${lsName}"?`)) return;
          const custom = getSavedPresets();
          delete custom[lsName];
          try { localStorage.setItem(LS_PRESETS_KEY, JSON.stringify(custom)); } catch (_) {}
          cfg.presetKey = '';
          saveLastConfigs(); renderMenu();
        };
        act.appendChild(dBtn);
      }
    }

    const rBtn = document.createElement('button');
    rBtn.className = 'random-btn mini-btn'; rBtn.textContent = '🎲';
    rBtn.onclick = () => { randCfg(cfg); saveLastConfigs(); renderMenu(); };

    act.appendChild(rBtn);
    top.append(bEl, act);
    card.appendChild(top);

    const ni = document.createElement('input');
    ni.type = 'text'; ni.value = cfg.name; ni.maxLength = 16;
    ni.oninput = () => { cfg.name = ni.value || `P${i + 1}`; saveLastConfigs(); };
    card.appendChild(ni);

    const swR = document.createElement('div');
    swR.className = 'swatch-row';
    COLORS.forEach((c, ci) => {
      const sw = document.createElement('div');
      sw.className = 'swatch' + (ci === cfg.colorIdx ? ' sel' : '');
      sw.style.background = c.main; sw.title = c.name;
      sw.onclick = () => { cfg.colorIdx = ci; saveLastConfigs(); renderMenu(); };
      swR.appendChild(sw);
    });
    card.appendChild(swR);

    const r2 = document.createElement('div');
    r2.className = 'row-2';
    const sPr = document.createElement('select');
    const savedKeys = Object.keys(savedMap);
    sPr.innerHTML = '<option value="">— Preset đã lưu —</option>'
      + (savedKeys.length ? savedKeys.map(k => `<option value="__ls:${k}"${cfg.presetKey === '__ls:' + k ? ' selected' : ''}>${k}</option>`).join('') : '<option value="" disabled>(Chưa có preset nào)</option>');
    sPr.onchange = () => {
      if (!sPr.value.startsWith('__ls:')) return;
      const sp = getSavedPresets()[sPr.value.slice(5)]; if (!sp) return;
      const kc = cfg.colorIdx;
      Object.assign(cfg, JSON.parse(JSON.stringify(sp)));
      cfg.colorIdx = kc;
      cfg.presetKey = sPr.value;
      saveLastConfigs(); renderMenu();
    };

    const sSt = document.createElement('select');
    MARTIAL_STYLES.forEach(ms => {
      const o = document.createElement('option');
      o.value = ms.id; o.textContent = 'Võ: ' + ms.name;
      if (ms.id === cfg.style) o.selected = true;
      sSt.appendChild(o);
    });
    sSt.onchange = () => { cfg.style = sSt.value; saveLastConfigs(); };
    r2.append(sPr, sSt); card.appendChild(r2);

    const sPers = document.createElement('select');
    PERSONALITIES.forEach(ps => {
      const o = document.createElement('option');
      o.value = ps.id; o.textContent = 'Tính cách: ' + ps.name;
      if (ps.id === (cfg.personality || 'balanced')) o.selected = true;
      sPers.appendChild(o);
    });
    const pDesc = document.createElement('div');
    pDesc.className = 'personality-desc';
    pDesc.textContent = (PMAP[cfg.personality || 'balanced'] || PMAP.balanced).desc;
    sPers.onchange = () => { cfg.personality = sPers.value; pDesc.textContent = (PMAP[cfg.personality] || PMAP.balanced).desc; saveLastConfigs(); };
    card.append(sPers, pDesc);

    const sW = document.createElement('select');
    WEAPONS.forEach(w => {
      const o = document.createElement('option');
      o.value = w.id; o.textContent = (w.divine ? '✦ ' : 'Vũ khí: ') + w.name;
      if (w.id === cfg.weapon) o.selected = true;
      sW.appendChild(o);
    });
    sW.onchange = () => { cfg.weapon = sW.value; updB(); saveLastConfigs(); };
    card.appendChild(sW);

    const sArm = document.createElement('select');
    sArm.disabled = isPlant;
    const mixOpt = document.createElement('option');
    mixOpt.value = 'mixed'; mixOpt.textContent = 'Giáp: — Mix từng phần —';
    if (cfg.armorSet === 'mixed') mixOpt.selected = true;
    sArm.appendChild(mixOpt);
    ARMORS.forEach(a => {
      const o = document.createElement('option');
      o.value = a.id; o.textContent = 'Giáp: ' + a.name;
      if (a.id === cfg.armorSet) o.selected = true;
      sArm.appendChild(o);
    });
    sArm.onchange = () => { if (sArm.value === 'mixed') return; applyArmorSet(cfg, sArm.value); saveLastConfigs(); renderMenu(); };
    card.appendChild(sArm);

    if (isPlant) {
      const nl = document.createElement('div'); nl.className = 'note-lock';
      nl.textContent = '🌿 Người Thực Vật: ×2 Thủ & khóa giáp.'; card.appendChild(nl);
    }
    if (isWolf) {
      const nw = document.createElement('div'); nw.className = 'note-warn';
      nw.textContent = '🐺 Người Sói: <40% HP đầu/thân/tổng tự vứt vũ khí!'; card.appendChild(nw);
    }

    const armDet = document.createElement('details');
    armDet.className = 'adv'; armDet.open = !!st.openArmor;
    armDet.ontoggle = () => { st.openArmor = armDet.open; };
    armDet.innerHTML = '<summary>Mix giáp từng bộ phận (6)</summary>';
    const armGrid = document.createElement('div'); armGrid.className = 'armor-grid adv-body';
    PART_KEYS.forEach(pk => {
      const l = document.createElement('span'); l.textContent = PART_LABELS[pk];
      const sp = document.createElement('select'); sp.disabled = isPlant;
      ARMORS.forEach(a => {
        if (a.id !== 'none' && !a.parts.includes(pk)) return;
        const o = document.createElement('option'); o.value = a.id; o.textContent = a.name;
        if (cfg.armors[pk] === a.id) o.selected = true; sp.appendChild(o);
      });
      sp.onchange = () => { cfg.armors[pk] = sp.value; cfg.armorSet = 'mixed'; sArm.value = 'mixed'; updB(); saveLastConfigs(); };
      armGrid.append(l, sp);
    });
    armDet.appendChild(armGrid); card.appendChild(armDet);

    const mkRow = d => {
      const row = document.createElement('div'); row.className = 'stat-row';
      const l = document.createElement('span'); l.textContent = d.label;
      
      const inp = document.createElement('input');
      inp.type = 'range'; inp.min = d.min; inp.max = d.max; inp.step = d.step; inp.value = cfg.stats[d.key];
      
      // Thay span bằng ô input type="number" để gõ trực tiếp
      const numInp = document.createElement('input');
      numInp.type = 'number'; numInp.min = d.min; numInp.max = d.max; numInp.step = d.step;
      numInp.value = cfg.stats[d.key];
      numInp.style.cssText = "width:58px; background:#0b111c; color:#e2e8f0; border:1px solid rgba(148,163,184,.28); border-radius:4px; text-align:right; font-size:11px; font-weight:600;";

      // Kéo slider thì cập nhật ô số
      inp.oninput = () => {
        cfg.stats[d.key] = Number(inp.value);
        numInp.value = inp.value;
        updB(); saveLastConfigs();
      };

      // Gõ số trực tiếp thì cập nhật slider và config
      numInp.oninput = () => {
        let val = Number(numInp.value);
        if (isNaN(val)) return;
        val = clamp(val, d.min, d.max);
        cfg.stats[d.key] = val;
        inp.value = val;
        updB(); saveLastConfigs();
      };

      row.append(l, inp, numInp); 
      return row;
    };
    STAT_DEFS.filter(d => d.basic).forEach(d => card.appendChild(mkRow(d)));

    const advStats = STAT_DEFS.filter(d => !d.basic);
    const adv = document.createElement('details');
    adv.className = 'adv'; adv.open = !!st.openStats;
    adv.ontoggle = () => { st.openStats = adv.open; };
    adv.innerHTML = `<summary>Chỉ số nâng cao (${advStats.length})</summary>`;
    const ab = document.createElement('div'); ab.className = 'adv-body';
    advStats.forEach(d => ab.appendChild(mkRow(d)));
    adv.appendChild(ab); card.appendChild(adv);

    const skD = document.createElement('details');
    skD.className = 'adv'; skD.open = !!st.openSkills;
    skD.ontoggle = () => { st.openSkills = skD.open; };
    const skS = document.createElement('summary');
    skS.textContent = `Kỹ năng (${cfg.skills.length}/${SKILLS.length})`;
    skD.appendChild(skS);

    const skTools = document.createElement('div'); skTools.className = 'skill-tools';
    const searchInp = document.createElement('input');
    searchInp.type = 'search'; searchInp.placeholder = 'Tìm skill...'; searchInp.value = st.search || '';
    const clrBtn = document.createElement('button');
    clrBtn.className = 'mini-btn'; clrBtn.textContent = 'Bỏ hết';
    clrBtn.onclick = () => { cfg.skills = []; saveLastConfigs(); renderMenu(); };
    skTools.append(searchInp, clrBtn);

    const filtRow = document.createElement('div'); filtRow.className = 'skill-filter-row';
    const filtDefs = [['all', 'Tất cả'], ['on', 'Đã chọn'], ['basic', 'Thường'], ['advanced', 'Cao cấp'], ['evolution', 'Tiến hóa']];
    const skListWrap = document.createElement('div');

    const drawChipsList = () => {
      skListWrap.innerHTML = '';
      const q = (st.search || '').trim().toLowerCase();
      [
        ['basic', 'Kỹ năng / Nội tại', ''],
        ['advanced', 'Kỹ năng / Nội tại Cao Cấp', 'adv-lbl'],
        ['evolution', 'Tiến Hóa (Hồi sinh chỉ chọn 1)', 'evo-lbl'],
      ].forEach(([gk, gl, cls]) => {
        if (st.filter !== 'all' && st.filter !== 'on' && st.filter !== gk) return;
        const items = SKILLS.filter(s => {
          if (s.cat !== gk) return false;
          if (st.filter === 'on' && !cfg.skills.includes(s.id)) return false;
          if (q && !s.name.toLowerCase().includes(q) && !s.id.toLowerCase().includes(q)) return false;
          return true;
        });
        if (!items.length) return;
        const hd = document.createElement('div'); hd.className = 'skill-group-label ' + cls; hd.textContent = `${gl} (${items.length})`;
        const ch = document.createElement('div'); ch.className = 'chips';
        items.forEach(s => {
          const el = document.createElement('span');
          const on = cfg.skills.includes(s.id);
          const activePetSkill = cfg.skills.find(id => PET_EXCL.includes(id));
          const petLocked = !on && PET_EXCL.includes(s.id) && activePetSkill && activePetSkill !== s.id;
          const deathLocked = !on && DEATH_EXCL.includes(s.id) && activeDeathSkill && activeDeathSkill !== s.id;
          const isLocked = petLocked || deathLocked;

          el.className = `chip ${s.cat}` + (on ? ' on' : '') + (isLocked ? ' locked' : '');
          el.textContent = s.name;
          if (petLocked) el.title = `Chỉ được chọn 1 thú/triệu hồi (đang chọn: ${SMAP[activePetSkill].name})`;
          else if (deathLocked) el.title = `Hồi sinh chỉ chọn 1 (đang chọn: ${SMAP[activeDeathSkill].name})`;
          el.onclick = () => {
            if (isLocked) return;
            const idx = cfg.skills.indexOf(s.id);
            if (idx >= 0) cfg.skills.splice(idx, 1);
            else { if (s.id === 'plantMan') applyArmorSet(cfg, 'none'); cfg.skills.push(s.id); }
            saveLastConfigs(); renderMenu();
          };
          ch.appendChild(el);
        });
        skListWrap.append(hd, ch);
      });
    };

    searchInp.oninput = () => { st.search = searchInp.value; drawChipsList(); };
    filtDefs.forEach(([fid, flbl]) => {
      const fb = document.createElement('button');
      fb.className = 'mini-btn' + (st.filter === fid ? ' active' : '');
      fb.textContent = flbl;
      fb.onclick = () => {
        st.filter = fid;
        filtRow.querySelectorAll('button').forEach(b => b.classList.remove('active'));
        fb.classList.add('active'); drawChipsList();
      };
      filtRow.appendChild(fb);
    });

    drawChipsList();
    skD.append(skTools, filtRow, skListWrap);
    card.appendChild(skD);
    fighterCards.appendChild(card);
  }
  menuBody.scrollTop = prevScroll;
}

function startMatch() {
  ModeManager.onBeforeLaunchMatch();
  saveLastConfigs();
  buildMap(matchConfig.mapId);
  if (typeof invalidateArenaCache === 'function') invalidateArenaCache();
  refreshWorldFlags();
  fighters = []; projectiles = []; beams = []; lightnings = []; blackholes = [];
  tornadoes = []; hazards = []; spikes = []; floorCracks = []; gunBarrages = [];
  droppedWeapons = []; flyingArmor = []; armorShards = []; particles = []; rings = [];
  afterimages = []; floatingTexts = []; decals = []; nets = []; hooks = [];
  vines = []; flytraps = []; kingCannons = []; stonePillars = []; miniSoldiers = []; healBeams = [];
  domains = []; musicNotes = []; snakes = []; drawnWalls = [];
  darkSpheres = []; spiderWebs = []; spiderThreads = []; cocoons = [];
  dragons = []; dragonBreaths = []; nextDragonId = 1;
  bloodFists = []; bloodFeet = []; bloodNeedles = []; bloodRainNeedles = [];
  portals = []; ironMaidens = []; excaliburs = [];
  portalSevers = []; guillotines = []; abyssMaws = [];

  truck = null; matchElapsed = 0; camQueue = []; musicBoxTimer = 0; musicBoxOwner = null;
  nukeBomb = null; focusCam = null; hitstop = 0; shake = 0; flashAlpha = 0;
  koTimer = 0; winnerText = ''; timeStopTimer = 0; timeStopOwner = null;
  camX = W / 2; camY = H / 2; camZoom = 1; dropSpawnTimer = rand(6, 10);

  const n = matchConfig.count;
  const pad = isWindmillMap ? 320 : (matchConfig.mapId === 'ultraNarrow' ? 60 : 110);
  const isCityWide = isWideMap && wideProps.lamps && wideProps.lamps.length > 0;
  const spawnL = isCityWide ? 120 : (isWideMap ? WALL_L + 160 : WALL_L + pad);
  const spawnR = isCityWide ? 1080 : (isWideMap ? WALL_R - 160 : WALL_R - pad);
  const span = spawnR - spawnL;
  for (let i = 0; i < n; i++) {
    let x = n === 1 ? W / 2 : spawnL + (i / (n - 1)) * span;
    if (isBossMap && matchConfig.spawnBoss !== false) {
      const half = Math.ceil(n / 2);
      if (i < half) {
        const leftCount = half;
        x = leftCount === 1 ? (WALL_L + 160 + 380) * 0.5 : WALL_L + 160 + (i / (leftCount - 1)) * (380 - (WALL_L + 160));
      } else {
        const rightCount = n - half, rightIndex = i - half;
        x = rightCount === 1 ? (820 + WALL_R - 160) * 0.5 : 820 + (rightIndex / (rightCount - 1)) * (WALL_R - 160 - 820);
      }
    }
    const y = isGravityRoom ? H * 0.48 : (isLavaMap ? 440 : FLOOR - 75);
    const f = new Fighter(i + 1, fighterConfigs[i], x, y, isBossMap ? (x <= 600 ? 1 : -1) : (x <= W / 2 ? 1 : -1));
    fighters.push(f);
    if (f.skills.has('king')) { queueCam({ type: 'kingIntro', fighter: f, timer: 2.0, maxTimer: 2.0 }); spawnPopup(f.head.x, f.head.y - 36, 'ĐỨC VUA GIÁ LÂM!', '#facc15', 19); }
    if (f.isFullIronMan) {
      const dirs = [[-220, -180], [260, -140], [-260, 40], [260, 60], [-180, 180], [200, 190]];
      PART_KEYS.forEach((pk, pi) => flyingArmor.push({ fighter: f, part: pk, x: x + dirs[pi][0], y: f.hip.y + dirs[pi][1], rot: rand(-2.5, 2.5), delay: pi * 0.14 }));
      queueCam({ type: 'ironmanIntro', fighter: f, timer: 1.9, maxTimer: 1.9 });
    }
  }
  Registry.runOnStartMatch();
  if (soundOn) { ensureAudio(); playSFX('snap'); }
}

let autoZoom = true;
let dragNode = null, pointerX = 0, pointerY = 0, viewScale = 1, viewOffX = 0, viewOffY = 0;
function toWorld(cx, cy) {
  const r = canvas.getBoundingClientRect();
  return { x: ((cx - r.left - viewOffX) / viewScale - W / 2) / camZoom + camX, y: ((cy - r.top - viewOffY) / viewScale - H / 2) / camZoom + camY };
}
canvas.addEventListener('contextmenu', e => { ModeManager.call('onContextMenu', e); });
canvas.addEventListener('pointerdown', e => {
  if (soundOn) ensureAudio();
  const p = toWorld(e.clientX, e.clientY); pointerX = p.x; pointerY = p.y;
  if (ModeManager.onPointerDown(e, p)) return;
  if (ModeManager.shouldLockDragNode()) return;
  let b = null, bd = 55; for (const f of fighters) for (const n of f.nodes) { const d = dist(p.x, p.y, n.x, n.y); if (d < bd) { bd = d; b = n; } }
  dragNode = b;
});
window.addEventListener('pointermove', e => {
  const p = toWorld(e.clientX, e.clientY); pointerX = p.x; pointerY = p.y;
  ModeManager.onPointerMove(e, p);
});
window.addEventListener('pointerup', e => {
  dragNode = null;
  ModeManager.onPointerUp(e);
});
canvas.addEventListener('wheel', e => {
  ModeManager.onWheel(e);
}, { passive: false });

let curDpr = 1;
function resize() {
  if (isRecording) return;
  const w = canvas.parentElement;
  const maxDpr = gfxLevel === 0 ? 1.0 : (gfxLevel === 1 ? 1.15 : (gfxLevel === 3 ? 2.0 : 1.35));
  curDpr = gfxLevel === 3 ? Math.min(Math.max(window.devicePixelRatio || 1, 1.5), 2.0) : Math.min(window.devicePixelRatio || 1, maxDpr);
  canvas.width = Math.floor(w.clientWidth * curDpr); canvas.height = Math.floor(w.clientHeight * curDpr);
  ctx.setTransform(curDpr, 0, 0, curDpr, 0, 0);
}
window.addEventListener('resize', resize);
resize();
loadLastConfigs();
ModeManager.get('tower').init();
renderMenu();
startMatch();

const FDT = 1 / 60;
let lastTs = 0, acc = 0;

function tick(ts) {
  requestAnimationFrame(tick);
  if (!lastTs) lastTs = ts;
  const rawDt = Math.min(0.05, (ts - lastTs) / 1000); lastTs = ts;
  if (!paused && menuOverlay.classList.contains('hidden')) {
    if (ModeManager.onUpdateTick(rawDt)) {
      // Mode handles this frame.
    } else if (hitstop > 0) { hitstop -= rawDt; shake *= 0.94; }
    else {
      const es = focusCam ? 0.48 : (koTimer > 1.6 ? 0.32 : simSpeed);
      acc += rawDt * es; let sf = 0;
      while (acc >= FDT && sf < 4) {
        acc -= FDT; sf++; simTime += FDT;
        const g = isGravityRoom ? 0 : (lowGravity ? 0.22 : 0.56);

        if (focusCam) {
          focusCam.timer -= FDT / 0.48;
          if (focusCam.type === 'bossPhase' && typeof TentacleBoss !== 'undefined') {
            TentacleBoss.tickCutscene(FDT / 0.48);
          }
          if (focusCam.type === 'wallBreaker' && focusCam.fighter.wallBreakStep > 0) focusCam.fighter.advanceWallBreaker(FDT);
          if (focusCam.fighter) {
            focusCam.fighter.applyActiveRagdoll(fighters);
            focusCam.fighter.stepPhysics(g * 0.45);
          }
          shake *= 0.9; flashAlpha *= 0.9;
		  
		  if (focusCam.type === 'ironmanIntro') {
  const fdt = FDT * 1.45;
  for (let i = particles.length - 1; i >= 0; i--) {
    const pt = particles[i];
    pt.x += pt.vx; pt.y += pt.vy; pt.vx *= pt.drag; pt.vy *= pt.drag; pt.vy += pt.grav; pt.life--;
    if (pt.life <= 0) { freeParticle(pt); particles[i] = particles[particles.length - 1]; particles.pop(); }
  }
  for (let i = flyingArmor.length - 1; i >= 0; i--) {
    const fa = flyingArmor[i];
    if (!fa.fighter || fa.fighter.dead) { flyingArmor.splice(i, 1); continue; }
    if (fa.delay > 0) { fa.delay -= fdt; continue; }
    const anc = fa.fighter.partAnchor(fa.part);
    fa.x += (anc.x - fa.x) * 0.28;
    fa.y += (anc.y - fa.y) * 0.28;
    fa.rot *= 0.78;
    if (dist(fa.x, fa.y, anc.x, anc.y) < 12) {
      if (fa.fighter.armor[fa.part]) fa.fighter.armor[fa.part].assembled = true;
      spawnSparks(anc.x, anc.y, 0, -1, '#fde047', 8, 8);
      playSFX('armor');
      flyingArmor.splice(i, 1);
    }
  }
}
if (focusCam.type === 'evilAbyss') {
  const p = 1 - focusCam.timer / focusCam.maxTimer;
  if (!focusCam.mawShown) {
    focusCam.mawShown = true;
    abyssMaws.push({ life: focusCam.maxTimer, maxLife: focusCam.maxTimer });
  }
  // Đồng bộ nhịp đóng hàm + cho hiệu ứng vòng/hạt/chữ chạy live trong cutscene
  for (const am of abyssMaws) am.life = Math.max(0, focusCam.timer);
  for (let i = rings.length - 1; i >= 0; i--) { rings[i].life -= 0.06; rings[i].r = rings[i].maxR * (1 - rings[i].life * rings[i].life); if (rings[i].life <= 0) rings.splice(i, 1); }
  for (let i = particles.length - 1; i >= 0; i--) { const pt = particles[i]; pt.x += pt.vx; pt.y += pt.vy; pt.vx *= pt.drag; pt.vy *= pt.drag; pt.vy += pt.grav; pt.life--; if (pt.life <= 0) { particles.splice(i, 1); freeParticle(pt); } }
  for (let i = floatingTexts.length - 1; i >= 0; i--) { const ft = floatingTexts[i]; ft.x += ft.vx; ft.y += ft.vy; ft.vy *= 0.94; ft.life -= ft.isPopup ? 0.022 : 0.028; if (ft.life <= 0) { floatingTexts.splice(i, 1); freeFT(ft); } }

  // Đẩy dần toàn bộ kẻ địch (cả Rồng & Thú) vào giữa sân theo nhịp khép hàm (0.36 -> 0.56)
  if (p >= 0.36 && p < 0.56) {
    for (const en of fighters) {
      if (en === focusCam.fighter || en.dead || Registry.isFriendly(focusCam.fighter, en)) continue;
      en.shiftPosition((W / 2 - en.hip.x) * 0.22, (H * 0.54 - en.hip.y) * 0.08);
    }
    for (const dr of dragons) {
      if (dr.dead || dr.owner === focusCam.fighter || Registry.isFriendly(focusCam.fighter, dr.owner)) continue;
      dr.x += (W / 2 - dr.x) * 0.22; dr.headX = dr.x + dr.facing * 72;
    }
    for (const pt of Registry.getActivePets()) {
      if (pt.owner === focusCam.fighter || Registry.isFriendly(focusCam.fighter, pt.owner)) continue;
      pt.x += (W / 2 - pt.x) * 0.22; pt.headX = pt.x + pt.facing * 56;
    }
  }

  // Đúng khoảnh khắc hàm ngoạm khép kín (p >= 0.56): ép chặt vào tâm + nổ hiệu ứng + 3 lớp âm thanh
  if (p >= 0.56 && !focusCam.bitten) {
    focusCam.bitten = true;
    focusCam.fighter.evilThreatTimer = 20.0;
    flashAlpha = 0.72; shake = 32;
    playSFX('roar'); playSFX('ironMaiden'); playSFX('explode');
    spawnRing(W / 2, H * 0.54, '#e879f9', 380, 14);
    spawnRing(W / 2, H * 0.54, '#ef4444', 240, 10);
    spawnParts(W / 2, H * 0.54, '#a855f7', 34, 15, 28, 5);
    spawnParts(W / 2, H * 0.54, '#ef4444', 28, 13, 26, 4.5);

    for (const en of fighters) {
      if (en === focusCam.fighter || en.dead || Registry.isFriendly(focusCam.fighter, en)) continue;
      en.shiftPosition(clamp(W / 2 + rand(-22, 22), WALL_L + 40, WALL_R - 40) - en.hip.x, 0);
      en.absoluteStunTimer = 3.0; en.stun = 3.0;
      const order = ['lLeg', 'rLeg', 'lArm', 'rArm', 'torso', 'head'].filter(pk => en.parts[pk].hp > 0);
      let totalLost = 0;
      for (let k = 0; k < Math.min(2, order.length); k++) {
        const pk = order[k], lost = en.parts[pk].hp;
        en.parts[pk].hp = 0; en.parts[pk].broken = true; totalLost += lost;
        if (focusCam.fighter.matchStats) { focusCam.fighter.matchStats.dmgDealt += lost; focusCam.fighter.matchStats.limbsBroken++; }
        if (en.matchStats) en.matchStats.dmgTaken += lost;
      }
      if (en.pixelTimer > 0) { en.pixelHp = Math.max(0, en.pixelHp - totalLost); en.hp = Math.max(0, Math.round(en.pixelHp)); }
      else en.hp = Math.max(0, Math.round(en.totalHp()));
      en.lastAttackerId = focusCam.fighter.id; en.hurtFlash = 1;
      spawnPopup(en.head.x, en.head.y - 34, 'QUÁI VẬT NGOẠM! CHOÁNG 3s!', '#e879f9', 16);
      checkDeathOrAnime(en, true);
    }
    for (const dr of dragons) {
      if (!dr.dead && dr.owner !== focusCam.fighter && !Registry.isFriendly(focusCam.fighter, dr.owner)) {
        dr.x = W / 2; dr.headX = dr.x + dr.facing * 72;
        dr.takeDamage(dr.maxHp * 0.30, focusCam.fighter, dr.x, dr.y, true);
      }
    }
    for (const pt of Registry.getActivePets()) {
      if (pt.owner !== focusCam.fighter && !Registry.isFriendly(focusCam.fighter, pt.owner) && typeof pt.takeDamage === 'function') {
        pt.x = W / 2; pt.headX = pt.x + pt.facing * 56;
        pt.takeDamage(pt.maxHp * 0.30, focusCam.fighter, pt.x, pt.y, true);
      }
    }
  }
}

          if (focusCam.type === 'assassin50') {
            const p = 1 - focusCam.timer / focusCam.maxTimer, f = focusCam.fighter, tgt = focusCam.target;
            if (p > 0.52 && !focusCam.slashed && tgt && !tgt.dead) {
              focusCam.slashed = true; for (let k = 0; k < 4; k++) f.pushAfterimage(0.55 - k * 0.1);
              f.shiftPosition(clamp(tgt.hip.x - tgt.facing * 46, WALL_L + 30, WALL_R - 30) - f.hip.x, tgt.hip.y - f.hip.y);
              f.facing = tgt.hip.x >= f.hip.x ? 1 : -1; f.assassinBackstabReady = true;
              dealDamage(f, tgt, f.stat('damage') * (f.weaponId !== 'none' ? f.getWeapon().dmg : 1.0), tgt.head.x, tgt.head.y, f.facing * 16, -6, true, 'slashCrit', 'ÁM SÁT ×3 ĐẦU!', 'head', true, true, false, true);
              f.state = 'RUN'; f.attackHit = true; f.stateTimer = 0;
            }
          }
          if (focusCam.type === 'domainIntro') {
            const p = 1 - focusCam.timer / focusCam.maxTimer;
            if (p >= 0.48 && !focusCam.snapped) {
              focusCam.snapped = true; flashAlpha = 0.5; shake = 20; playSFX('timestop');
              domains.push({ owner: focusCam.fighter, life: 16, maxLife: 16 });
              spawnRing(W / 2, H / 2, '#38bdf8', 680, 14);
            }
          }
          if (focusCam.timer <= 0) {
            const done = focusCam;
            if (done.type === 'dragonCall') { dragons.push(new Dragon(nextDragonId++, done.fighter, done.elem, done.fighter.hip.x < W / 2 ? -1 : 1)); playSFX('roar'); }
            if (done.type === 'lifeButton' && !done.fighter.dead) {
              const f = done.fighter;
              if (Math.random() < 0.20) { f.healAllPartsFull(); f.statMult *= 2; spawnRing(f.hip.x, f.hip.y, '#4ade80', 180, 10); playSFX('anime'); spawnPopup(f.head.x, f.head.y - 34, 'TRÚNG 20%! FULL + ×2!', '#4ade80', 19); }
              else {
                const limbs = ['lArm', 'rArm', 'lLeg', 'rLeg'].filter(k => !f.parts[k].broken);
                if (limbs.length) { const pk = limbs[Math.floor(Math.random() * limbs.length)]; f.parts[pk].hp = 0; f.parts[pk].broken = true; f.hp = Math.max(0, Math.round(f.totalHp())); playSFX('armorBreak'); spawnPopup(f.head.x, f.head.y - 34, `XUI 80%! MẤT ${PART_LABELS[pk].toUpperCase()}!`, '#ef4444', 18); }
                else { f.parts.torso.hp = Math.max(1, f.parts.torso.hp * 0.25); f.hp = Math.max(0, Math.round(f.totalHp())); playSFX('explode'); }
              }
            }
            if (done.type === 'isekai') { flashAlpha = 0.8; shake = 16; spawnRing(done.fighter.hip.x, done.fighter.hip.y, '#fef08a', 260, 12); }

            // v13: Phán Quyết Cuối Cùng (Chân Thần — xuyên mọi thứ, -99% HP hiện tại của Đầu)
            if (done.type === 'judgment') {
              flashAlpha = 0.85; shake = 28; playSFX('excalibur');
              for (const en of fighters) {
                if (en === done.fighter || en.dead || Registry.isFriendly(done.fighter, en)) continue;
                guillotines.push({ x: en.head.x, y: en.head.y, life: 0.9, maxLife: 0.9 });
                const loss = Math.max(0, en.parts.head.hp * 0.99);
                en.parts.head.hp = Math.max(1, en.parts.head.hp - loss);
                if (en.pixelTimer > 0) { en.pixelHp = Math.max(1, en.pixelHp - loss); en.hp = Math.round(en.pixelHp); }
                else en.hp = Math.max(1, Math.round(en.totalHp()));
                en.lastAttackerId = done.fighter.id;
                en.hurtFlash = 1;
                if (done.fighter.matchStats) done.fighter.matchStats.dmgDealt += loss;
                if (en.matchStats) en.matchStats.dmgTaken += loss;
                spawnPopup(en.head.x, en.head.y - 34, 'PHÁN QUYẾT -99% ĐẦU!', '#fef08a', 18);
                checkDeathOrAnime(en);
              }
              for (const dr of dragons) {
                if (dr.dead || dr.owner === done.fighter || Registry.isFriendly(done.fighter, dr.owner)) continue;
                guillotines.push({ x: dr.headX, y: dr.headY, life: 0.9, maxLife: 0.9 });
                dr.takeDamage(Math.max(1, dr.hp * 0.99), done.fighter, dr.headX, dr.headY, true);
              }
            }

            // v13: Đoạt Giới Môn (Hư Không Thần — 2 cổng cắt 2 bộ phận về 0)
            if (done.type === 'portalSever' && done.cuts) {
              flashAlpha = 0.45; shake = 22; playSFX('portal');
              for (const c of done.cuts) {
                if (!c.target || c.target.dead || Registry.isFriendly(done.fighter, c.target)) continue;
                const anc = c.target.partAnchor(c.part);
                portalSevers.push({ x: anc.x, y: anc.y, ang: rand(-0.6, 0.6), life: 0.85, maxLife: 0.85 });
                const lost = Math.max(0, c.target.parts[c.part].hp);
                c.target.parts[c.part].hp = 0; c.target.parts[c.part].broken = true;
                if (c.target.pixelTimer > 0) { c.target.pixelHp = Math.max(0, c.target.pixelHp - lost); c.target.hp = Math.max(0, Math.round(c.target.pixelHp)); }
                else c.target.hp = Math.max(0, Math.round(c.target.totalHp()));
                c.target.lastAttackerId = done.fighter.id;
                if (done.fighter.matchStats) { done.fighter.matchStats.dmgDealt += lost; done.fighter.matchStats.limbsBroken++; }
                if (c.target.matchStats) c.target.matchStats.dmgTaken += lost;
                spawnPopup(anc.x, anc.y - 24, `CẮT ${PART_LABELS[c.part].toUpperCase()} = 0!`, '#7dd3fc', 16);
                checkDeathOrAnime(c.target);
              }
            }

            // v13: Quái Vật Vực Thẳm (Ác Thần — xuyên mọi thứ, cắt 2 bộ phận ưu tiên chân, choáng tuyệt đối 3s, Đe Dọa 20s)
            if (done.type === 'evilAbyss' && !done.bitten) {
              abyssMaws.push({ life: 1.15, maxLife: 1.15 });
              done.fighter.evilThreatTimer = 20.0;
              flashAlpha = 0.55; shake = 26; playSFX('roar');
              for (const en of fighters) {
                if (en === done.fighter || en.dead || Registry.isFriendly(done.fighter, en)) continue;
                en.absoluteStunTimer = 3.0; en.stun = 3.0;
                const order = ['lLeg', 'rLeg', 'lArm', 'rArm', 'torso', 'head'].filter(pk => en.parts[pk].hp > 0);
                let totalLost = 0;
                for (let k = 0; k < Math.min(2, order.length); k++) {
                  const pk = order[k], lost = en.parts[pk].hp;
                  en.parts[pk].hp = 0; en.parts[pk].broken = true; totalLost += lost;
                  if (done.fighter.matchStats) { done.fighter.matchStats.dmgDealt += lost; done.fighter.matchStats.limbsBroken++; }
                  if (en.matchStats) en.matchStats.dmgTaken += lost;
                }
                if (en.pixelTimer > 0) { en.pixelHp = Math.max(0, en.pixelHp - totalLost); en.hp = Math.max(0, Math.round(en.pixelHp)); }
                else en.hp = Math.max(0, Math.round(en.totalHp()));
                en.lastAttackerId = done.fighter.id; en.hurtFlash = 1;
                spawnPopup(en.head.x, en.head.y - 34, 'CHOÁNG TUYỆT ĐỐI 3s!', '#e879f9', 16);
                checkDeathOrAnime(en);
              }
              for (const dr of dragons) {
                if (!dr.dead && dr.owner !== done.fighter && !Registry.isFriendly(done.fighter, dr.owner)) dr.takeDamage(dr.maxHp * 0.30, done.fighter, dr.x, dr.y, true);
              }
            }

            Registry.runFocusCamDone(done);
            focusCam = camQueue.length ? camQueue.shift() : null;
          }
        } else {
          if (timeStopTimer > 0) {
            timeStopTimer -= FDT;
            if (timeStopTimer <= 0) {
              for (const f of fighters) if (f !== timeStopOwner && !f.dead) { for (const n of f.nodes) addV(n, f.pendingTimeVel.x, f.pendingTimeVel.y); f.pendingTimeVel = { x: 0, y: 0 }; }
              timeStopOwner = null;
            }
          }
          refreshWorldFlags();
          for (const f of fighters) {
            if (timeStopTimer > 0 && f !== timeStopOwner && !isGodLike(f)) continue;
            f.updateAI(fighters, FDT); f.applyActiveRagdoll(fighters);
          }
          if (dragNode) { dragNode.x += (pointerX - dragNode.x) * 0.38; dragNode.y += (pointerY - dragNode.y) * 0.38; }
          separateBodies();
          for (const f of fighters) {
            if (timeStopTimer > 0 && f !== timeStopOwner && !isGodLike(f)) continue;
            f.stepPhysics(g);
          }
          for (let i = 0; i < fighters.length; i++) for (let j = i + 1; j < fighters.length; j++) resolveCombatPair(fighters[i], fighters[j]);
          for (const f of fighters) if (!f.dead) checkMeleeDragons(f);
          updateWorld(FDT, g);
        }

        if (koTimer > 0 || winnerText !== '') {
          const bossHostile = fighters.some(f => !f.dead) && Registry.getActivePets().some(p => !p.dead && p.isBoss);
          const stillHostile = bossHostile || fighters.some((a, i) => !a.dead && fighters.some((b, j) => j > i && !b.dead && !Registry.isFriendly(a, b)));
          if (stillHostile) { koTimer = 0; winnerText = ''; }
          else {
            koTimer -= FDT / Math.max(0.32, es);
            if (koTimer <= 0) {
              if (!ModeManager.onMatchEnded() && matchConfig.autoRematch) startMatch();
            }
          }
        }
      }
    }
  }

  let tx = W / 2, ty = H / 2, tz = 1;
  const modeCamera = ModeManager.onGetCamera(rawDt);
  if (modeCamera) {
    tx = modeCamera.x; ty = modeCamera.y; tz = modeCamera.zoom;
  } else if (focusCam && focusCam.type !== 'isekai') {
    const p = 1 - focusCam.timer / focusCam.maxTimer;
    if (focusCam.type === 'dragonCall' && p >= 0.42) { tx = W / 2; ty = H * 0.28; tz = 1.25; }
    else if (focusCam.type === 'domainIntro') { tx = W / 2; ty = H * 0.42; tz = p < 0.6 ? 2.2 : 1.1; }
    else if (focusCam.type === 'portalSever') {
      if (p < 0.42) {
        tx = clamp(focusCam.fighter.hip.x, W * 0.2, W * 0.8);
        ty = clamp(focusCam.fighter.head.y, H * 0.18, H * 0.8);
        tz = 2.25;
      } else {
        tx = W / 2; ty = H * 0.45; tz = 1.25;
      }
    } else if (focusCam.type === 'evilAbyss') {
  if (p < 0.22) {
    tx = clamp(focusCam.fighter.head.x, W * 0.2, W * 0.8);
    ty = clamp(focusCam.fighter.head.y, H * 0.18, H * 0.8);
    tz = 2.1;
  } else {
    tx = W / 2; ty = H / 2; tz = 1.02;
  }
} else if (focusCam.type === 'judgment') {
  tx = clamp(focusCam.fighter.head.x, W * 0.2, W * 0.8);
  ty = clamp(focusCam.fighter.head.y, H * 0.18, H * 0.8);
  tz = 2.45;
} else if (focusCam.type === 'bossPhase' && focusCam.boss) {
  tx = focusCam.boss.x;
  ty = focusCam.boss.y - 35;
  tz = 1.15;
    } else {
      tx = clamp(focusCam.fighter.hip.x, W * 0.2, W * 0.8);
      ty = clamp(focusCam.fighter.hip.y - 18, H * 0.22, H * 0.8);
      tz = focusCam.type === 'nuke' ? 2.4 : (focusCam.type === 'lifeButton' ? 2.4 : 2.0);
    }
  } else if (isWideMap || autoZoom) {
    const alive = fighters.filter(f => !f.dead && !f.voidDead);
    if (isBossMap) {
      tz = Math.min(W / (WALL_R - WALL_L + 120), H / (FLOOR - CEIL + 90));
      tx = (WALL_L + WALL_R) * 0.5;
      ty = (CEIL + FLOOR) * 0.5 - 6;
    } else if (isWideMap && alive.length >= 1) {
      let minX = alive[0].hip.x, maxX = alive[0].hip.x, minY = alive[0].chest.y, maxY = alive[0].hip.y;
      for (const f of alive) {
        minX = Math.min(minX, f.hip.x); maxX = Math.max(maxX, f.hip.x);
        minY = Math.min(minY, f.chest.y); maxY = Math.max(maxY, f.hip.y);
      }
      const minZ = Math.max(0.36, W / (WALL_R - WALL_L + 140));
      const maxZ = autoZoom && alive.length === 2 ? 1.55 : 1.0;
      tz = clamp(Math.min(W / (maxX - minX + 320), H / (maxY - minY + 220)), minZ, maxZ);
      const halfW = W * 0.5 / tz, halfH = H * 0.5 / tz;
      tx = halfW * 2 >= (WALL_R - WALL_L + 80)
        ? (WALL_L + WALL_R) * 0.5
        : clamp((minX + maxX) * 0.5, WALL_L - 40 + halfW, WALL_R + 40 - halfW);
      ty = halfH >= H * 0.5 ? H * 0.5 : clamp((minY + maxY) * 0.5 - 20, halfH, H - halfH);
    } else if (autoZoom && alive.length === 2) {
      const a = alive[0], b = alive[1];
      const hasBigPet = dragons.some(d => !d.dead) || Registry.getActivePets().length > 0;
      const maxZ = hasBigPet ? 1.22 : 1.9;
      const padX = 240 + (a.scale + b.scale) * 55;
      const padY = 190 + (a.scale + b.scale) * 45;
      const spanX = Math.abs(a.hip.x - b.hip.x) + padX;
      const spanY = Math.abs(a.hip.y - b.hip.y) + padY;
      tz = clamp(Math.min(W / spanX, H / spanY), 1.0, maxZ);

      const halfW = (W * 0.5) / tz;
      const halfH = (H * 0.5) / tz;
      const midX = (a.hip.x + b.hip.x) * 0.5;
      const midY = (a.chest.y + b.chest.y) * 0.5 - 24;
      tx = clamp(midX, halfW, W - halfW);
      ty = clamp(midY, halfH, H - halfH);
    }
  }
  const camLerpPos = focusCam ? 0.14 : 0.08;
  const camLerpZoom = focusCam ? 0.12 : 0.06;
  camX += (tx - camX) * camLerpPos;
  camY += (ty - camY) * camLerpPos;
  camZoom += (tz - camZoom) * camLerpZoom;

  ctx.setTransform(curDpr, 0, 0, curDpr, 0, 0);
  const w = canvas.parentElement, vw = w.clientWidth, vh = w.clientHeight;
  ctx.fillStyle = '#06090f'; ctx.fillRect(0, 0, vw, vh);
  const screenRatio = vw / Math.max(1, vh), baseRatio = W / H;
  const drawW = screenRatio > baseRatio ? H * screenRatio : W;
  const extraW = (drawW - W) / 2;
  viewScale = (screenRatio > baseRatio ? vh / H : Math.min(vw / W, vh / H)) || 1;
  viewOffX = (vw - W * viewScale) * 0.5;
  viewOffY = (vh - H * viewScale) * 0.5;
  const sx = (Math.random() - 0.5) * shake * 2, sy = (Math.random() - 0.5) * shake * 2;

  ctx.save(); ctx.translate(viewOffX + sx * viewScale, viewOffY + sy * viewScale); ctx.scale(viewScale, viewScale);
  ctx.save(); ctx.beginPath(); ctx.rect(screenRatio > baseRatio ? -extraW : 0, 0, screenRatio > baseRatio ? drawW : W, H); ctx.clip(); ctx.translate(W / 2, H / 2); ctx.scale(camZoom, camZoom); ctx.translate(-camX, -camY);
  ctx.save();
  try { if (!ModeManager.onDrawBackdrop(ctx)) drawArena(); } finally { ctx.restore(); }
  ctx.save();
  try { ModeManager.onDrawWorldOverlay(ctx); } finally { ctx.restore(); }
  ctx.save();
  try { drawWorldFX(); } finally { ctx.restore(); }
  for (const f of ModeManager.onSortFighters(fighters)) {
    ctx.save();
    try { if (!ModeManager.onDrawFighterWrapper(ctx, f)) f.draw(ctx); } finally { ctx.restore(); }
  }
  if (dragNode) { ctx.strokeStyle = 'rgba(255,255,255,.45)'; ctx.lineWidth = 2; ctx.setLineDash([6, 6]); ctx.beginPath(); ctx.moveTo(dragNode.x, dragNode.y); ctx.lineTo(pointerX, pointerY); ctx.stroke(); ctx.setLineDash([]); }
  ctx.restore();
  const ovX = screenRatio > baseRatio ? -extraW - 20 : 0;
  const ovW = screenRatio > baseRatio ? drawW + 40 : W;
  if (timeStopTimer > 0) { ctx.fillStyle = 'rgba(88,28,135,.22)'; ctx.fillRect(ovX, 0, ovW, H); }
  drawCutsceneOverlay();
  if (!focusCam) {
    if (!ModeManager.onDrawHUD(ctx)) drawTopHUD();
  }
  if (flashAlpha > 0.01) { ctx.fillStyle = `rgba(255,255,255,${flashAlpha})`; ctx.fillRect(ovX, 0, ovW, H); }
  ctx.restore();
}

requestAnimationFrame(tick);


// Tự động hiện và ẩn thanh công cụ.
(() => {
 const bar = $('gameToolbar') || document.querySelector('.toolbar');
 const toggleBtn = $('btnToggleToolbar');
 const popover = $('settingsPopover');
 if (!bar || !popover) return;

 let hideTimer = null;
 let mouseOverBar = false;
 const isTouchDevice = ('ontouchstart' in window) || navigator.maxTouchPoints > 0;

 function hideBar() {
   clearTimeout(hideTimer);
   bar.classList.remove('visible');
   bar.inert = true;
   if (toggleBtn) {
     toggleBtn.hidden = false;
     toggleBtn.setAttribute('aria-expanded', 'false');
   }
 }

 function showBar() {
   if (ModeManager.shouldHideToolbar()) return;
   bar.classList.add('visible');
   bar.inert = false;
   if (toggleBtn) {
     toggleBtn.hidden = true;
     toggleBtn.setAttribute('aria-expanded', 'true');
   }
   clearTimeout(hideTimer);
   hideTimer = setTimeout(() => {
     const popoverOpen = !popover.classList.contains('hidden');
     if (!mouseOverBar && !popoverOpen && !bar.querySelector(':focus-visible')) hideBar();
   }, 3000);
 }

 if (toggleBtn) toggleBtn.onclick = (e) => {
   e.stopPropagation();
   if (bar.classList.contains('visible')) hideBar();
   else showBar();
 };

 window.addEventListener('pointermove', (e) => {
   if (e.pointerType === 'mouse' && !isTouchDevice && e.clientY >= window.innerHeight - 50) showBar();
 });
 bar.addEventListener('pointerenter', (e) => {
   if (e.pointerType !== 'mouse' || isTouchDevice) return;
   mouseOverBar = true;
   clearTimeout(hideTimer);
 });
 bar.addEventListener('pointerleave', (e) => {
   if (e.pointerType !== 'mouse' || isTouchDevice) return;
   mouseOverBar = false;
   showBar();
 });
 window.addEventListener('touchstart', (e) => {
   if (toggleBtn && toggleBtn.contains(e.target)) return;
   if (e.touches[0] && e.touches[0].clientY >= window.innerHeight - 60 &&
       !bar.classList.contains('visible')) showBar();
 }, { passive: true });
 bar.addEventListener('touchstart', () => clearTimeout(hideTimer), { passive: true });
 bar.addEventListener('touchend', showBar, { passive: true });
 bar.addEventListener('touchcancel', showBar, { passive: true });
 bar.addEventListener('click', () => { if (bar.classList.contains('visible')) showBar(); });
 new MutationObserver(() => { if (bar.classList.contains('visible')) showBar(); })
   .observe(popover, { attributes: true, attributeFilter: ['class'] });
 hideBar();
})();

(() => {
  const startOv = $('startOverlay');
  if (!startOv) return;
  const syncStartUI = () => {
    if ($('lblStartTower')) {
      $('lblStartTower').textContent = 'Tầng ' + ModeManager.get('tower').currentFloor + '/100 (Mở: ' + ModeManager.get('tower').maxUnlocked + ')';
    }
    if ($('btnStartMute')) $('btnStartMute').textContent = soundOn ? '🔊' : '🔇';
    if ($('btnStartMusic')) $('btnStartMusic').classList.toggle('active', musicTrackIdx > 0);
  };
  const leaveStart = () => {
    settingsPopover.classList.add('hidden');
    startOv.classList.add('hidden');
  };
  const leaveTower = () => {
    ModeManager.exit();
  };
  syncStartUI();
  window.syncStartUI = syncStartUI;
  if ($('btnStartManual')) $('btnStartManual').onclick = () => {
    leaveStart();
    ModeManager.enter('manual');
  };
  $('btnStartTower').onclick = () => {
    leaveStart();
    ModeManager.enter('tower');
    renderMenu();
    menuOverlay.classList.remove('hidden');
  };
  $('btnStartDev').onclick = () => {
    leaveStart();
    leaveTower();
    renderMenu();
    menuOverlay.classList.remove('hidden');
  };
  $('btnStartQuick').onclick = () => {
    leaveStart();
    leaveTower();
    menuOverlay.classList.add('hidden');
    randAll();
    startMatch();
  };
  $('btnStartSettings').onclick = e => {
    e.stopPropagation();
    settingsPopover.classList.toggle('hidden');
  };
  $('btnStartMute').onclick = () => { $('btnSound').click(); syncStartUI(); };
  $('btnStartMusic').onclick = () => { $('btnMusic').click(); syncStartUI(); };
  $('btnStartFs').onclick = () => { if ($('btnFullscreen')) $('btnFullscreen').click(); };
  $('btnHome').onclick = () => {
    if (typeof TowerMode !== 'undefined' && TowerMode.inTowerFight) TowerMode.exit();
    menuOverlay.classList.add('hidden');
    settingsPopover.classList.add('hidden');
    syncStartUI();
    startOv.classList.remove('hidden');
  };
  $('btnSound').addEventListener('click', syncStartUI);
  $('btnMusic').addEventListener('click', syncStartUI);
})();
