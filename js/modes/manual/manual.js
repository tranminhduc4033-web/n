'use strict';

// ==========================================================
// MANUAL.JS - CHẾ ĐỘ TỰ ĐIỀU KHIỂN CHUYÊN SÂU (1P vs AI)
// HỖ TRỢ: FULL CÀI ĐẶT PHÍM · TỔ HỢP COMBO · NHU THUẬT BẺ CHI · TÚM VẬT
// ==========================================================
const ManualMode = {
  active: false,
  autoFallback: false,
  touchUI: false,
  uiEl: null,
  settingsModalEl: null,
  _bound: false,
  _hudTimer: 0,
  _initedModule: false,
  _jumpLatched: false,
  _flashTimers: {},
  _listeningAction: null,

  DEFAULT_KEYS: {
    left: 'KeyA',
    right: 'KeyD',
    jump: 'KeyW',
    down: 'KeyS',
    dodge: 'KeyJ',
    block: 'KeyK',
    attack: 'KeyL',
    grapple: 'KeyI',
    sk0: 'Digit1',
    sk1: 'Digit2',
    sk2: 'Digit3',
    sk3: 'Digit4',
    sk4: 'Digit5',
    sk5: 'Digit6',
  },

  keys: {},

  ACTION_LABELS: {
    left: 'Đi Trái',
    right: 'Đi Phải',
    jump: 'Nhảy / Hướng Lên',
    down: 'Cúi / Rơi Nhanh',
    dodge: 'Né / Lộn (J)',
    block: 'Đỡ / Parry (K)',
    attack: 'Đánh / Combo (L)',
    grapple: 'Túm / Khóa Chi (I)',
    sk0: 'Kỹ Năng 1',
    sk1: 'Kỹ Năng 2',
    sk2: 'Kỹ Năng 3',
    sk3: 'Kỹ Năng 4',
    sk4: 'Kỹ Năng 5',
    sk5: 'Kỹ Năng 6',
  },

  p1: {
    l: false, r: false, u: false, d: false,
    dodge: false, block: false, attack: false, grapple: false,
    sk: [false, false, false, false, false, false],
    lastAttackTime: 0,
    comboStep: 0,
    postDodgeTimer: 0,
  },

  MANUAL_ACTIVE_IDS: new Set([
    'darkSphere', 'meteor', 'stealArmor', 'hook', 'net', 'chargedPunch', 'musicBox',
    'pixelArt', 'sleep', 'cry', 'stealWeapon', 'shrink', 'wallBreaker', 'gunBarrage',
    'groundSpikes', 'ice', 'clone', 'suplex', 'shield', 'weaponUpgrade', 'giant',
    'giantLimb', 'auraFarm', 'timestop', 'iceAge', 'telekinesis', 'blackhole',
    'tornado', 'lightning', 'fireball', 'beam', 'blink', 'dashSlash', 'swap',
    'grab', 'swingThrow', 'collarCrit', 'obese', 'bite', 'taunt', 'spit', 'banana',
  ]),

  SKILL_ICONS: {
    darkSphere: '🌑', meteor: '☄️', stealArmor: '🧲', hook: '🪝', net: '🕸️',
    chargedPunch: '💥', musicBox: '🎵', pixelArt: '👾', sleep: '😴', cry: '😭',
    stealWeapon: '🤏', shrink: '🔬', wallBreaker: '🧱', gunBarrage: '🔫',
    groundSpikes: '🪨', ice: '❄️', clone: '👤', suplex: '🤼', shield: '🛡️',
    weaponUpgrade: '✨', giant: '🗿', giantLimb: '🦾', auraFarm: '🟣',
    timestop: '⏱️', iceAge: '🧊', telekinesis: '🧠', blackhole: '🕳️',
    tornado: '🌪️', lightning: '⚡', fireball: '🔥', beam: '🔷', blink: '💨',
    dashSlash: '⚔️', swap: '🔄', grab: '✋', swingThrow: '🌀', collarCrit: '👊',
    obese: '🫃', bite: '🦷', taunt: '🤬', spit: '💦', banana: '🍌',
  },

  loadKeybinds() {
    this.keys = { ...this.DEFAULT_KEYS };
    try {
      const saved = JSON.parse(localStorage.getItem('stickman_manual_keybinds_v2') || 'null');
      if (saved && typeof saved === 'object') Object.assign(this.keys, saved);
    } catch (_) {}
  },

  saveKeybinds() {
    try {
      localStorage.setItem('stickman_manual_keybinds_v2', JSON.stringify(this.keys));
    } catch (_) {}
  },

  formatKeyName(code) {
    if (!code) return '—';
    if (code.startsWith('Key')) return code.slice(3);
    if (code.startsWith('Digit')) return code.slice(5);
    if (code.startsWith('Numpad')) return 'Num' + code.slice(6);
    if (code === 'Space') return 'Space';
    if (code === 'ShiftLeft' || code === 'ShiftRight') return 'Shift';
    if (code === 'ControlLeft' || code === 'ControlRight') return 'Ctrl';
    if (code === 'AltLeft' || code === 'AltRight') return 'Alt';
    if (code === 'ArrowLeft') return '←';
    if (code === 'ArrowRight') return '→';
    if (code === 'ArrowUp') return '↑';
    if (code === 'ArrowDown') return '↓';
    return code;
  },

  detectTouch() {
    try {
      return (typeof window !== 'undefined' && window.matchMedia && window.matchMedia('(pointer: coarse)').matches)
        || (typeof window !== 'undefined' && 'ontouchstart' in window && typeof navigator !== 'undefined' && (navigator.maxTouchPoints || 0) > 0);
    } catch (_) {
      return false;
    }
  },

  isControlling(f) {
    return !!(this.active && !this.autoFallback && f && f.pluginData && f.pluginData._manual === 'p1');
  },

  isHoldingBlock(f) {
    return this.isControlling(f) && !!this.p1.block;
  },

  init() {
    this.loadKeybinds();

    if (!this._initedModule) {
      this._initedModule = true;
      Registry.registerModule({
        id: 'manualControlModule',
        onStartMatch() {
          if (!ManualMode.active) return;
          ManualMode.assignFighters();
          ManualMode.renderSkillButtons();
        },
        onDrawFighter(ctx, f) {
          if (!ManualMode.active || ManualMode.autoFallback || f.dead || f.voidDead) return;
          if (!f.pluginData || f.pluginData._manual !== 'p1') return;
          const s = f.scale || 1;
          const y = f.head.y - f.head.r - 18 * s;
          ctx.save();
          ctx.fillStyle = '#38bdf8';
          ctx.strokeStyle = '#090d16';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.moveTo(f.head.x, y + 8 * s);
          ctx.lineTo(f.head.x - 6 * s, y);
          ctx.lineTo(f.head.x + 6 * s, y);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
          ctx.font = '900 10px system-ui,sans-serif';
          ctx.textAlign = 'center';
          ctx.fillStyle = '#bae6fd';
          ctx.fillText('P1', f.head.x, y - 2 * s);
          ctx.restore();
        },
      });
    }

    if (this._bound) return;
    this._bound = true;

    const handleKey = (e, down) => {
      if (!this.active) return;

      if (this._listeningAction && down) {
        e.preventDefault();
        e.stopPropagation();
        this.keys[this._listeningAction] = e.code;
        this.saveKeybinds();
        this._listeningAction = null;
        this.renderKeybindsModal();
        this.updateDockLabels();
        return;
      }

      const ae = document.activeElement;
      if (ae && ['INPUT', 'TEXTAREA', 'SELECT'].includes(ae.tagName)) return;
      if (typeof menuOverlay !== 'undefined' && !menuOverlay.classList.contains('hidden')) return;

      let action = null;
      for (const [act, code] of Object.entries(this.keys)) {
        if (code === e.code) { action = act; break; }
      }
      if (!action && e.code === 'Space' && this.keys.jump === 'KeyW') action = 'jump';

      if (!action) return;
      if (e.code.startsWith('Arrow') || e.code === 'Space') e.preventDefault();

      if (action.startsWith('sk')) {
        const idx = Number(action.slice(2));
        if (down) {
          this.p1.sk[idx] = true;
          this._flashKey(`sk${idx}`);
        }
      } else {
        const map = {
          left: 'l', right: 'r', jump: 'u', down: 'd',
          dodge: 'dodge', block: 'block', attack: 'attack', grapple: 'grapple'
        };
        const pKey = map[action];
        if (pKey) {
          this.p1[pKey] = down;
          if (['dodge', 'block', 'attack', 'grapple'].includes(pKey)) this._syncActionHighlight();
        }
      }
    };

    window.addEventListener('keydown', e => handleKey(e, true));
    window.addEventListener('keyup', e => handleKey(e, false));
    window.addEventListener('blur', () => this.clearInputs());
  },

  _flashKey(id) {
    if (!this.uiEl) return;
    const el = this.uiEl.querySelector(`[data-flash="${id}"]`);
    if (!el) return;
    el.classList.add('down');
    clearTimeout(this._flashTimers[id]);
    this._flashTimers[id] = setTimeout(() => el.classList.remove('down'), 140);
  },

  _syncActionHighlight() {
    if (!this.uiEl) return;
    const set = (sel, on) => this.uiEl.querySelectorAll(sel).forEach(el => el.classList.toggle('down', !!on));
    set('[data-act="dodge"]', this.p1.dodge);
    set('[data-act="block"]', this.p1.block);
    set('[data-act="attack"]', this.p1.attack);
    set('[data-act="grapple"]', this.p1.grapple);
  },

  clearInputs() {
    this.p1.l = false; this.p1.r = false; this.p1.u = false; this.p1.d = false;
    this.p1.dodge = false; this.p1.block = false; this.p1.attack = false; this.p1.grapple = false;
    this.p1.sk = [false, false, false, false, false, false];
    this.p1.postDodgeTimer = 0;
    this._jumpLatched = false;
    this._syncActionHighlight();
  },

  assignFighters() {
    for (const f of fighters) {
      if (f && f.pluginData) f.pluginData._manual = null;
    }
    if (fighters[0]) fighters[0].pluginData._manual = 'p1';
  },

  getActiveSkills(f) {
    if (!f || !f.skills) return [];
    const out = [];
    for (const id of f.skills) {
      const sk = SMAP[id];
      if (!sk || sk.passive || !this.MANUAL_ACTIVE_IDS.has(id)) continue;
      out.push(sk);
      if (out.length >= 6) break;
    }
    return out;
  },

  handleFighterInput(f, opp, all, d, absDx, dy, grounded, nw, dt) {
    if (!this.isControlling(f)) return false;
    const pad = this.p1;
    pad.postDodgeTimer = Math.max(0, pad.postDodgeTimer - dt);

    const mvH = (pad.l ? -1 : 0) + (pad.r ? 1 : 0);
    const hasOpp = !!(opp && !opp.dead);
    const facingOpp = hasOpp ? (opp.hip.x >= f.hip.x ? 1 : -1) : f.facing;
    const isMovingForward = mvH !== 0 && mvH === f.facing;
    const isMovingBackward = mvH !== 0 && mvH === -f.facing;

    // 1. Hướng mặt
    if (mvH !== 0 && !['DODGE', 'SLIDE', 'VAULT', 'WALL_CLIMB'].includes(f.state)) {
      f.facing = mvH;
    } else if (mvH === 0 && hasOpp && f.state === 'ATTACK') {
      f.facing = facingOpp;
    }

    // 2. Di chuyển
    if (f.state === 'RUN') {
      if (mvH !== 0) {
        f.commitMode = 'RUSH';
        if (isGravityRoom) addV(f.hip, mvH * 0.52 * Math.min(3.2, f.stat('speed')), 0);
      } else {
        f.commitMode = 'HOLD';
        if (grounded && !isGravityRoom) {
          const vx = f.hip.x - f.hip.ox;
          f.hip.ox = f.hip.x - vx * 0.72;
        }
      }
      if (isGravityRoom) {
        const mvV = (pad.u ? -1 : 0) + (pad.d ? 1 : 0);
        if (mvV !== 0) addV(f.hip, 0, mvV * 0.52 * Math.min(3.2, f.stat('speed')));
      }
    }

    // 3. Nhảy (ấn riêng W để nhảy; nếu ấn cùng lúc với Đánh thì dành cho W+L đấm móc)
    if (pad.u && !pad.attack && !this._jumpLatched && !isGravityRoom) {
      this._jumpLatched = true;
      if (f.state === 'RUN' && grounded && f.jumpCooldown <= 0 && f.canUse('lLeg') && f.canUse('rLeg')) {
        const jvx = mvH * 8.5 * clamp(f.stat('speed'), 0.65, 1.5);
        const jvy = -13.8 * clamp(f.stat('speed') * 0.92, 0.75, 1.35);
        f.jump(jvx, jvy);
      }
    } else if (!pad.u) {
      this._jumpLatched = false;
    }

    // 4. Rơi nhanh khi trên không
    if (pad.d && !grounded && !isGravityRoom && f.state === 'RUN') {
      addV(f.hip, 0, 0.95);
    }

    // 5. Đỡ / Parry (phím K - giữ để đỡ, nhả để thôi)
    if (pad.block && f.posture > 10) {
      if (f.state === 'RUN') {
        f.state = 'BLOCK';
        f.guardActiveTime = 0;
        f.stateTimer = 0.25;
      } else if (f.state === 'BLOCK') {
        f.stateTimer = 0.25;
      }
      pad.dodge = false;
      return true;
    } else if (!pad.block && f.state === 'BLOCK') {
      f.state = 'RUN';
      f.stateTimer = 0;
    }

    // 6. Chờ đòn trước hoàn tất
    if (f.state !== 'RUN') return true;

    // 7. Né / Lộn (phím J)
    if (pad.dodge) {
      pad.dodge = false;
      if (f.aiEvasiveCd <= 0) {
        f.state = 'DODGE';
        f.dodgeDir = mvH !== 0 ? mvH : -f.facing;
        f.stateTimer = 0.28;
        f.aiEvasiveCd = 1.05;
        f.defenseReactionCd = 0.35;
        pad.postDodgeTimer = 0.42;
        for (const n of f.nodes) addV(n, f.dodgeDir * 9.5, grounded ? -5.0 : -2.0);
        spawnParts(f.hip.x, f.hip.y + 28 * f.scale, '#cbd5e1', 6, 4, 16, 3.5);
        return true;
      }
    }

    // 8. Kỹ năng 1–6
    const activeSkills = this.getActiveSkills(f);
    for (let i = 0; i < 6; i++) {
      if (!pad.sk[i]) continue;
      pad.sk[i] = false;
      const sk = activeSkills[i];
      if (sk && f.isSkillReady(sk.id) && opp && !opp.dead) {
        f.useSkillCost(sk.id);
        f.executeSkill(sk.id, opp, all);
        return true;
      }
    }

    // 9. TÚM / BẺ CHI NHU THUẬT / ĐÔ VẬT (Phím I hoặc K + L)
    const isGrappleCombo = pad.grapple || (pad.block && pad.attack);
    if (isGrappleCombo && hasOpp && !opp.isDragonProxy) {
      pad.grapple = false;
      const closeRange = d < 98 * Math.max(f.scale, opp.scale || 1);

      if (closeRange) {
        // Đè ngồi đấm mặt nếu địch đang ngã hoặc stun
        if ((opp.stun > 0.1 || !opp.isGrounded()) && f.isSkillReady('groundPound')) {
          f.useSkillCost('groundPound');
          f.mountTarget = opp; f.mountTimer = 1.2; f.mountTick = 0.05;
          spawnPopup(opp.head.x, opp.head.y - 24, 'NGỒI ĐẤM MẶT!', '#fb7185', 15);
          return true;
        }

        // BẺ TAY / BẺ CHÂN NHU THUẬT & ĐÔ VẬT
        if (f.style === 'jujutsu' || f.style === 'wrestling') {
          f.lockTarget = opp;
          f.lockPart = Math.random() < 0.5 ? 'lArm' : 'rArm';
          f.lockTimer = 0.95;
          f.lockTick = 0.08;
          spawnPopup(opp.head.x, opp.head.y - 24, f.lockPart === 'lArm' ? 'BẺ TAY (NHU THUẬT)!' : 'BẺ CHÂN (NHU THUẬT)!', '#fbbf24', 15);
          playSFX('parry');
          return true;
        }

        // Quật ngửa Suplex
        if (f.isSkillReady('suplex') || isMovingBackward) {
          if (f.isSkillReady('suplex')) f.useSkillCost('suplex');
          f.suplexTarget = opp; f.suplexTimer = 0.62;
          f.suplexArm = Math.random() < 0.5 ? 'lArm' : 'rArm';
          spawnPopup(f.hip.x, f.hip.y - 28, 'QUẬT NGỬA!', '#fbbf24', 15);
          return true;
        }

        // Túm cổ đấm Crit
        if (f.isSkillReady('collarCrit')) {
          f.useSkillCost('collarCrit');
          f.collarTarget = opp; f.collarTimer = 1.25; f.collarTick = 0.08;
          spawnPopup(f.hip.x, f.hip.y - 30, 'TÚM CỔ CRIT!', '#fb7185', 15);
          return true;
        }

        // Túm ném
        if (f.isSkillReady('grab')) {
          f.useSkillCost('grab');
          f.grabTarget = opp; f.grabTimer = 0.58;
          spawnPopup(f.hip.x, f.hip.y - 30, 'TÚM NÉM!', '#fde047', 14);
          return true;
        }

        // Cụng đầu
        if (f.isSkillReady('headbutt') || pad.block) {
          if (f.isSkillReady('headbutt')) f.useSkillCost('headbutt');
          f.startAttack('headbutt');
          return true;
        }

        // Cắn xé
        if (f.isSkillReady('bite')) {
          f.useSkillCost('bite');
          f.biteTarget = opp; f.biteTimer = 0.95; f.biteTick = 0.1;
          f.healHp(f.totalMaxHp() * 0.05, false);
          spawnPopup(opp.head.x, opp.head.y - 22, 'NGOẠM +5% HP!', '#fb7185', 14);
          return true;
        }

        // Đẩy Sumo / Húc vai
        if (f.style === 'sumo') { f.startAttack('sumoPush'); return true; }
        if (f.style === 'baji') { f.startAttack('shoulderRam'); return true; }

        f.startAttack('launchUpper');
        return true;
      }
    }

    // 10. TẤN CÔNG THƯỜNG & TỔ HỢP HƯỚNG (Phím Attack L)
    if (pad.attack) {
      const w = f.getWeapon();

      // Vũ khí tầm xa
      if (w.type === 'ranged' && f.canUse('rArm') && (w.id === 'nuke' || d > 48 * f.scale || !hasOpp)) {
        if (f.weaponCd <= 0 && hasOpp) {
          if (w.id === 'nuke' && !f.nukeUsed) { f.triggerNuke(); return true; }
          if (w.id === 'divineBow') {
            if (f.divineBowAimTimer <= 0) {
              f.divineBowAimTimer = 0.65;
              f.divineBowAimTarget = opp;
              spawnPopup(f.head.x, f.head.y - 24, 'NGẮM THÁNH TIỄN...', '#fef08a', 12);
            }
            return true;
          }
          f.fireRanged(opp, w.id);
        }
        return true;
      }

      if (f.cooldown <= 0) {
        let chosenMove = null;
        const nowMs = performance.now();
        const closeMelee = hasOpp && d < 95 * f.scale;

        // Tổ hợp 1: Phản công lướt sau né
        if (pad.postDodgeTimer > 0) {
          pad.postDodgeTimer = 0;
          addV(f.hip, f.facing * 12, -2);
          chosenMove = 'jab';
          spawnPopup(f.head.x, f.head.y - 24, 'PHẢN CÔNG!', '#fde047', 14);
        }
        // Tổ hợp 2: Cúi + Đánh (S + L)
        else if (pad.d) {
          if (closeMelee && (f.style === 'jujutsu' || f.style === 'wrestling')) {
            f.lockTarget = opp;
            f.lockPart = Math.random() < 0.5 ? 'lArm' : 'rArm';
            f.lockTimer = 0.95;
            f.lockTick = 0.08;
            spawnPopup(opp.head.x, opp.head.y - 24, f.lockPart === 'lArm' ? 'BẺ TAY (NHU THUẬT)!' : 'BẺ CHÂN (NHU THUẬT)!', '#fbbf24', 15);
            playSFX('parry');
            return true;
          } else {
            chosenMove = 'trip'; // Quét chân
          }
        }
        // Tổ hợp 3: Lên / Trên không + Đánh (W + L)
        else if (pad.u || !grounded) {
          if (!grounded) {
            chosenMove = 'dropKick'; // Phi cước đạp ngực
          } else {
            chosenMove = (f.style === 'baji' || f.isSkillReady('launchUpper')) ? 'launchUpper' : 'uppercut'; // Đấm móc hất tung
          }
        }
        // Tổ hợp 4: Tiến + Đánh
        else if (isMovingForward) {
          if (f.style === 'baji') chosenMove = 'shoulderRam';
          else if (f.style === 'sumo') chosenMove = 'sumoPush';
          else {
            addV(f.hip, f.facing * 5.5, 0);
            chosenMove = 'jab';
          }
        }
        // Tổ hợp 5: Lùi + Đánh
        else if (isMovingBackward) {
          chosenMove = (f.style === 'drunken' || f.style === 'wingchun') ? 'slap' : 'kick';
        }
        // Tổ hợp 6: Đánh thường -> Chuỗi combo 3 đòn liên hoàn (L - L - L)
        else {
          if (nowMs - pad.lastAttackTime < 550) {
            pad.comboStep = (pad.comboStep + 1) % 3;
          } else {
            pad.comboStep = 0;
          }
          pad.lastAttackTime = nowMs;

          if (f.werewolfActive) chosenMove = 'wolfClaw';
          else if (w.rapid) chosenMove = 'jab';
          else if (pad.comboStep === 0) chosenMove = 'jab';
          else if (pad.comboStep === 1) chosenMove = 'uppercut';
          else chosenMove = (f.style === 'taekwondo' || f.style === 'capoeira') ? 'spinKick' : 'kick';
        }

        if (chosenMove) {
          f.startAttack(chosenMove);
          if (hasOpp) {
            f.attackAimOff = clamp((opp.chest.y - f.chest.y) / Math.max(0.5, f.scale), -34, 34);
          }
        }
      }
    }

    return true;
  },

  ensureUI() {
    if (this.uiEl) return;
    if (!document.getElementById('manualUiStyles')) {
      const st = document.createElement('style');
      st.id = 'manualUiStyles';
      st.textContent = `
        #manualHud{position:fixed;inset:0;z-index:48;pointer-events:none;display:none;font-family:system-ui,-apple-system,sans-serif;}
        #manualHud.show{display:block;}

        .mn-top{position:fixed;top:4px;left:50%;transform:translateX(-50%);display:flex;gap:4px;align-items:center;pointer-events:auto;background:rgba(8,13,24,.82);border:1px solid rgba(148,163,184,.26);border-radius:999px;padding:2px 8px;backdrop-filter:blur(6px);z-index:52;}
        .mn-top button{padding:2px 8px;font-size:11px;font-weight:700;border-radius:999px;border-color:rgba(148,163,184,.22);background:rgba(22,32,51,.85);color:#cbd5e1;height:22px;display:flex;align-items:center;gap:3px;cursor:pointer;}
        .mn-top button:hover{background:rgba(30,41,59,.95);color:#fff;}

        /* PC: Hotbar 1 dòng mỏng sát đáy màn hình */
        .mn-dock-pc{position:fixed;bottom:4px;left:50%;transform:translateX(-50%);display:flex;align-items:center;gap:6px;pointer-events:auto;background:rgba(8,13,24,.86);border:1px solid rgba(148,163,184,.26);border-radius:10px;padding:4px 8px;backdrop-filter:blur(8px);box-shadow:0 6px 20px rgba(0,0,0,.55);max-width:calc(100vw - 16px);}
        #manualHud.is-touch .mn-dock-pc{display:none;}
        .mn-pc-skills{display:flex;align-items:center;gap:5px;}
        .mn-pc-sep{width:1px;height:24px;background:rgba(148,163,184,.24);flex:0 0 auto;}
        .mn-pc-acts{display:flex;align-items:center;gap:4px;}
        .mn-pc-move{font-size:10px;color:#94a3b8;white-space:nowrap;padding-right:2px;}
        .mn-kbd{display:inline-flex;align-items:center;justify-content:center;min-width:17px;height:17px;padding:0 4px;border-radius:4px;background:rgba(30,41,59,.95);border:1px solid rgba(148,163,184,.42);border-bottom-width:2px;color:#e2e8f0;font-size:9.5px;font-weight:800;font-family:inherit;line-height:1;}

        .mn-sk-pc{position:relative;overflow:hidden;display:flex;align-items:center;gap:5px;height:30px;padding:0 8px 0 5px;border-radius:7px;background:rgba(19,29,48,.92);border:1px solid rgba(148,163,184,.32);color:#f1f5f9;font-size:11px;font-weight:700;cursor:pointer;white-space:nowrap;max-width:138px;transition:transform .08s,border-color .12s,opacity .12s;}
        .mn-sk-pc:hover{border-color:#7dd3fc;}
        .mn-sk-pc.down{transform:scale(.94);border-color:#fde047;background:rgba(56,189,248,.28);}
        .mn-sk-pc .mn-ic{font-size:13px;line-height:1;flex:0 0 auto;}
        .mn-sk-pc .mn-nm{overflow:hidden;text-overflow:ellipsis;white-space:nowrap;max-width:78px;}
        .mn-sk-pc .mn-cd-txt{font-size:10px;font-weight:800;color:#fde047;margin-left:2px;flex:0 0 auto;}
        .mn-sk-pc .mn-cd-bar{position:absolute;left:0;bottom:0;height:2.5px;background:#38bdf8;width:0;pointer-events:none;transition:width .08s linear;}
        .mn-sk-pc.cd{opacity:.52;border-color:rgba(148,163,184,.2);}
        .mn-sk-pc.no-mp{opacity:.58;border-color:rgba(192,132,252,.5);}
        .mn-sk-pc.no-mp .mn-cd-txt{color:#d8b4fe;}
        .mn-sk-empty{font-size:10.5px;color:#64748b;padding:0 6px;white-space:nowrap;}

        .mn-act-pc{display:flex;align-items:center;gap:4px;height:30px;padding:0 8px 0 5px;border-radius:7px;background:rgba(19,29,48,.92);border:1px solid rgba(148,163,184,.3);color:#e2e8f0;font-size:11px;font-weight:800;cursor:pointer;white-space:nowrap;transition:transform .08s,background .1s;}
        .mn-act-pc.dodge{border-color:rgba(250,204,21,.45);color:#fef08a;}
        .mn-act-pc.block{border-color:rgba(56,189,248,.45);color:#bae6fd;}
        .mn-act-pc.attack{border-color:rgba(248,113,113,.5);color:#fecaca;}
        .mn-act-pc.grapple{border-color:rgba(192,132,252,.5);color:#e9d5ff;}
        .mn-act-pc.down,.mn-act-pc:active{transform:scale(.93);filter:brightness(1.28);}
        .mn-act-pc.dodge.down{background:rgba(250,204,21,.28);}
        .mn-act-pc.block.down{background:rgba(56,189,248,.28);}
        .mn-act-pc.attack.down{background:rgba(239,68,68,.35);}
        .mn-act-pc.grapple.down{background:rgba(168,85,247,.35);}

        /* Mobile Touch: cụm nút góc dưới */
        .mn-touch{display:none;}
        #manualHud.is-touch .mn-touch{display:block;}
        .mn-pad-l,.mn-pad-r{position:fixed;bottom:10px;display:flex;gap:7px;align-items:flex-end;pointer-events:auto;touch-action:none;}
        .mn-pad-l{left:10px;}
        .mn-pad-r{right:10px;flex-direction:column;align-items:flex-end;gap:6px;}
        .mn-t-row{display:flex;gap:6px;align-items:center;}
        .mn-t-skills{display:grid;grid-template-columns:repeat(3,minmax(56px,auto));gap:5px;justify-items:end;}
        .mn-t-btn{min-width:48px;height:48px;border-radius:13px;background:rgba(15,23,42,.5);border:1.5px solid rgba(148,163,184,.38);color:rgba(248,250,252,.92);font-weight:900;font-size:14px;display:flex;flex-direction:column;align-items:center;justify-content:center;padding:2px 6px;user-select:none;-webkit-user-select:none;touch-action:none;cursor:pointer;backdrop-filter:blur(3px);}
        .mn-t-btn:active,.mn-t-btn.down{transform:scale(.92);background:rgba(56,189,248,.4);border-color:#7dd3fc;}
        .mn-t-btn.atk{min-width:60px;height:60px;border-radius:50%;background:rgba(220,38,38,.38);border-color:rgba(252,165,165,.7);font-size:12px;}
        .mn-t-btn.blk{background:rgba(56,189,248,.24);border-color:rgba(125,211,252,.65);font-size:12px;}
        .mn-t-btn.ddg{background:rgba(250,204,21,.22);border-color:rgba(253,224,71,.65);font-size:12px;}
        .mn-t-btn.grp{background:rgba(168,85,247,.22);border-color:rgba(192,132,252,.65);font-size:11px;}
        .mn-t-sk{position:relative;overflow:hidden;min-width:62px;max-width:78px;height:36px;border-radius:9px;background:rgba(19,29,48,.58);border:1.5px solid rgba(192,132,252,.52);color:#f1f5f9;font-size:9.5px;font-weight:800;display:flex;flex-direction:column;align-items:center;justify-content:center;padding:2px 5px;touch-action:none;cursor:pointer;}
        .mn-t-sk .mn-nm{max-width:66px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;line-height:1.1;}
        .mn-t-sk small{font-size:8.5px;color:#fde047;line-height:1;}
        .mn-t-sk.cd{opacity:.42;border-color:rgba(148,163,184,.28);}
        .mn-t-sk.no-mp{opacity:.48;}
        .mn-t-sk.no-mp small{color:#d8b4fe;}
        .mn-t-sk.down{transform:scale(.92);background:rgba(56,189,248,.38);}

        /* Modal cài đặt phím & tra cứu combo */
        .mn-modal{position:fixed;inset:0;z-index:90;background:rgba(4,7,14,.88);backdrop-filter:blur(8px);display:none;align-items:center;justify-content:center;padding:12px;font-family:system-ui,-apple-system,sans-serif;}
        .mn-modal-box{width:min(860px,100%);max-height:90vh;background:#0f172a;border:1px solid rgba(148,163,184,.32);border-radius:14px;display:flex;flex-direction:column;overflow:hidden;box-shadow:0 24px 60px rgba(0,0,0,.75);}
        .mn-modal-header{padding:10px 16px;background:#131d31;border-bottom:1px solid rgba(148,163,184,.2);display:flex;justify-content:space-between;align-items:center;gap:8px;}
        .mn-modal-body{padding:14px 16px;overflow-y:auto;display:grid;grid-template-columns:1.15fr 0.85fr;gap:16px;}
        @media(max-width:700px){.mn-modal-body{grid-template-columns:1fr;}}
        .mn-sec-title{font-size:12px;font-weight:900;color:#7dd3fc;text-transform:uppercase;letter-spacing:.4px;margin-bottom:8px;}
        .mn-kb-grid{display:grid;grid-template-columns:1fr 1fr;gap:6px;}
        .mn-kb-item{display:flex;justify-content:space-between;align-items:center;background:#172236;border:1px solid rgba(148,163,184,.2);border-radius:7px;padding:5px 8px;font-size:11.5px;}
        .mn-kb-item span{color:#94a3b8;font-weight:600;}
        .mn-kb-btn{min-width:68px;padding:3px 8px;border-radius:6px;background:#0b111c;color:#fde047;border:1px solid rgba(253,224,71,.4);font-size:11.5px;font-weight:800;cursor:pointer;text-align:center;}
        .mn-kb-btn.listening{background:#7f1d1d;color:#fff;border-color:#ef4444;animation:recPulse 1s infinite;}
        .mn-combo-box{background:#111a2c;border:1px solid rgba(148,163,184,.2);border-radius:10px;padding:10px;display:flex;flex-direction:column;gap:8px;}
        .mn-combo-row{display:flex;flex-direction:column;gap:2px;border-bottom:1px solid rgba(148,163,184,.14);padding-bottom:6px;}
        .mn-combo-row:last-child{border-bottom:none;padding-bottom:0;}
        .mn-combo-input{font-size:11px;font-weight:800;color:#fde047;}
        .mn-combo-desc{font-size:11px;color:#e2e8f0;line-height:1.3;}
      `;
      document.head.appendChild(st);
    }

    const el = document.createElement('div');
    el.id = 'manualHud';
    el.innerHTML = `
      <div class="mn-top">
        <button id="mnBtnHome" title="Trang đầu">🏠</button>
        <button id="mnBtnMenu" title="Mở Menu chỉnh tướng">⚙ Menu</button>
        <button id="mnBtnReset" title="Đấu lại">↻</button>
        <button id="mnBtnAuto" title="Chuyển Tay / AI">🎮 Tay</button>
        <button id="mnBtnKeys" title="Cài đặt phím & Bí kíp combo">⌨ Phím</button>
        <button id="mnBtnLayout" title="Đổi giao diện PC / Điện thoại">💻</button>
      </div>

      <div class="mn-dock-pc">
        <div class="mn-pc-move" id="mnPcMoveGuide"></div>
        <div class="mn-pc-sep"></div>
        <div class="mn-pc-skills" id="mnPcSkills"></div>
        <div class="mn-pc-sep"></div>
        <div class="mn-pc-acts">
          <button class="mn-act-pc dodge" data-act="dodge" title="Né / Lộn"><span class="mn-kbd" id="lblKbdDodge">J</span>Né</button>
          <button class="mn-act-pc block" data-act="block" title="Đỡ / Parry"><span class="mn-kbd" id="lblKbdBlock">K</span>Đỡ</button>
          <button class="mn-act-pc attack" data-act="attack" title="Đánh / Combo"><span class="mn-kbd" id="lblKbdAttack">L</span>Đánh</button>
          <button class="mn-act-pc grapple" data-act="grapple" title="Túm / Khóa chi Nhu Thuật"><span class="mn-kbd" id="lblKbdGrapple">I</span>Túm</button>
        </div>
      </div>

      <div class="mn-touch">
        <div class="mn-pad-l">
          <button class="mn-t-btn" data-act="left">◀</button>
          <button class="mn-t-btn" data-act="jump">▲</button>
          <button class="mn-t-btn" data-act="right">▶</button>
        </div>
        <div class="mn-pad-r">
          <div class="mn-t-skills" id="mnTouchSkills"></div>
          <div class="mn-t-row">
            <button class="mn-t-btn ddg" data-act="dodge">NÉ</button>
            <button class="mn-t-btn blk" data-act="block">ĐỠ</button>
            <button class="mn-t-btn grp" data-act="grapple">TÚM</button>
            <button class="mn-t-btn atk" data-act="attack">ĐÁNH</button>
          </div>
        </div>
      </div>
    `;
    document.body.appendChild(el);
    this.uiEl = el;

    el.querySelector('#mnBtnHome').onclick = () => {
      ModeManager.exit();
      if (typeof menuOverlay !== 'undefined') menuOverlay.classList.add('hidden');
      if (typeof window.syncStartUI === 'function') window.syncStartUI();
      if ($('startOverlay')) $('startOverlay').classList.remove('hidden');
    };
    el.querySelector('#mnBtnMenu').onclick = () => {
      this.clearInputs();
      if (typeof renderMenu === 'function') renderMenu();
      if (typeof menuOverlay !== 'undefined') menuOverlay.classList.remove('hidden');
    };
    el.querySelector('#mnBtnReset').onclick = () => {
      this.clearInputs();
      startMatch();
    };
    el.querySelector('#mnBtnAuto').onclick = () => {
      this.autoFallback = !this.autoFallback;
      this.clearInputs();
      this.syncTopBar();
    };
    el.querySelector('#mnBtnKeys').onclick = () => {
      this.openKeybindsModal();
    };
    el.querySelector('#mnBtnLayout').onclick = () => {
      this.touchUI = !this.touchUI;
      this.clearInputs();
      this.syncTopBar();
    };

    const bindHold = (btn, act) => {
      const pKey = { left: 'l', right: 'r', jump: 'u', down: 'd', dodge: 'dodge', block: 'block', attack: 'attack', grapple: 'grapple' }[act];
      if (!pKey) return;
      const press = e => {
        e.preventDefault();
        btn.classList.add('down');
        this.p1[pKey] = true;
      };
      const release = e => {
        if (e) e.preventDefault();
        btn.classList.remove('down');
        this.p1[pKey] = false;
      };
      btn.addEventListener('pointerdown', press);
      btn.addEventListener('pointerup', release);
      btn.addEventListener('pointercancel', release);
      btn.addEventListener('pointerleave', release);
    };
    el.querySelectorAll('[data-act]').forEach(btn => bindHold(btn, btn.dataset.act));

    this.updateDockLabels();
  },

  updateDockLabels() {
    if (!this.uiEl) return;
    const g = this.uiEl.querySelector('#mnPcMoveGuide');
    if (g) {
      g.innerHTML = `<span class="mn-kbd">${this.formatKeyName(this.keys.left)}</span><span class="mn-kbd">${this.formatKeyName(this.keys.right)}</span> Đi · <span class="mn-kbd">${this.formatKeyName(this.keys.jump)}</span> Nhảy · <span class="mn-kbd">${this.formatKeyName(this.keys.down)}</span> Xuống`;
    }
    const setLbl = (id, act) => {
      const el = this.uiEl.querySelector(id);
      if (el) el.textContent = this.formatKeyName(this.keys[act]);
    };
    setLbl('#lblKbdDodge', 'dodge');
    setLbl('#lblKbdBlock', 'block');
    setLbl('#lblKbdAttack', 'attack');
    setLbl('#lblKbdGrapple', 'grapple');
  },

  syncTopBar() {
    if (!this.uiEl) return;
    this.uiEl.classList.toggle('is-touch', this.touchUI);
    const aBtn = this.uiEl.querySelector('#mnBtnAuto');
    const lBtn = this.uiEl.querySelector('#mnBtnLayout');
    if (aBtn) {
      aBtn.textContent = this.autoFallback ? '🤖 Auto AI' : '🎮 Tay';
      aBtn.classList.toggle('active', this.autoFallback);
    }
    if (lBtn) {
      lBtn.textContent = this.touchUI ? '📱' : '💻';
      lBtn.title = this.touchUI ? 'Đang dùng nút cảm ứng (bấm chuyển sang PC)' : 'Đang dùng giao diện PC (bấm hiện nút cảm ứng)';
    }
  },

  renderSkillButtons() {
    if (!this.uiEl) return;
    const pcWrap = this.uiEl.querySelector('#mnPcSkills');
    const tWrap = this.uiEl.querySelector('#mnTouchSkills');
    const list = this.getActiveSkills(fighters[0]);

    if (pcWrap) {
      pcWrap.innerHTML = '';
      if (!list.length) {
        pcWrap.innerHTML = '<span class="mn-sk-empty">Không có chiêu chủ động</span>';
      } else {
        list.forEach((sk, i) => {
          const btn = document.createElement('button');
          btn.className = 'mn-sk-pc';
          btn.dataset.idx = String(i);
          btn.dataset.flash = `sk${i}`;
          const kCode = this.keys[`sk${i}`];
          const kLabel = this.formatKeyName(kCode);
          btn.title = `${sk.name} · MP: ${sk.mp} · CD: ${sk.cd}s (Phím [${kLabel}])`;
          const ic = this.SKILL_ICONS[sk.id] || '✨';
          const nm = sk.name.split('(')[0].trim();
          btn.innerHTML = `<span class="mn-kbd">${kLabel}</span><span class="mn-ic">${ic}</span><span class="mn-nm">${nm}</span><span class="mn-cd-txt"></span><span class="mn-cd-bar"></span>`;
          btn.addEventListener('pointerdown', e => {
            e.preventDefault();
            this.p1.sk[i] = true;
            this._flashKey(`sk${i}`);
          });
          pcWrap.appendChild(btn);
        });
      }
    }

    if (tWrap) {
      tWrap.innerHTML = '';
      list.forEach((sk, i) => {
        const btn = document.createElement('button');
        btn.className = 'mn-t-sk';
        btn.dataset.idx = String(i);
        const ic = this.SKILL_ICONS[sk.id] || '✨';
        const nm = sk.name.split('(')[0].trim();
        btn.innerHTML = `<span class="mn-nm">${ic} ${nm}</span><small></small>`;
        btn.addEventListener('pointerdown', e => {
          e.preventDefault();
          this.p1.sk[i] = true;
          btn.classList.add('down');
          setTimeout(() => btn.classList.remove('down'), 140);
        });
        tWrap.appendChild(btn);
      });
    }
  },

  updateSkillButtons(dt) {
    this._hudTimer -= dt;
    if (this._hudTimer > 0 || !this.uiEl) return;
    this._hudTimer = 0.08;
    const f = fighters[0];
    if (!f) return;
    const list = this.getActiveSkills(f);
    const pcBtns = this.uiEl.querySelectorAll('#mnPcSkills .mn-sk-pc');
    if (list.length > 0 && pcBtns.length !== list.length) { this.renderSkillButtons(); return; }

    list.forEach((sk, i) => {
      const cd = Math.max(0, f.skillCooldowns[sk.id] || 0);
      const maxCd = Math.max(0.1, sk.cd * (1 - f.stat('cdr') / 100) * (chaosMode ? 0.5 : 1));
      const noMp = f.mp < sk.mp;
      const txt = cd > 0.05 ? `${cd.toFixed(1)}s` : (noMp ? `${sk.mp}MP` : '');
      const pct = cd > 0.05 ? clamp((cd / maxCd) * 100, 0, 100) : 0;

      const pb = pcBtns[i];
      if (pb) {
        pb.classList.toggle('cd', cd > 0.05);
        pb.classList.toggle('no-mp', cd <= 0.05 && noMp);
        const ct = pb.querySelector('.mn-cd-txt');
        const cb = pb.querySelector('.mn-cd-bar');
        if (ct) ct.textContent = txt;
        if (cb) cb.style.width = `${pct}%`;
      }
      const tb = this.uiEl.querySelector(`#mnTouchSkills .mn-t-sk[data-idx="${i}"]`);
      if (tb) {
        tb.classList.toggle('cd', cd > 0.05);
        tb.classList.toggle('no-mp', cd <= 0.05 && noMp);
        const sm = tb.querySelector('small');
        if (sm) sm.textContent = txt;
      }
    });
  },

  openKeybindsModal() {
    if (!this.settingsModalEl) {
      const m = document.createElement('div');
      m.className = 'mn-modal';
      document.body.appendChild(m);
      this.settingsModalEl = m;
    }
    this.renderKeybindsModal();
    this.settingsModalEl.style.display = 'flex';
  },

  closeKeybindsModal() {
    this._listeningAction = null;
    if (this.settingsModalEl) this.settingsModalEl.style.display = 'none';
    this.updateDockLabels();
    this.renderSkillButtons();
  },

  renderKeybindsModal() {
    if (!this.settingsModalEl) return;
    const m = this.settingsModalEl;

    const renderItem = act => `
      <div class="mn-kb-item">
        <span>${this.ACTION_LABELS[act]}</span>
        <button class="mn-kb-btn ${this._listeningAction === act ? 'listening' : ''}" data-bind="${act}">
          ${this._listeningAction === act ? 'Bấm phím...' : this.formatKeyName(this.keys[act])}
        </button>
      </div>`;

    m.innerHTML = `
      <div class="mn-modal-box">
        <div class="mn-modal-header">
          <div style="font-weight:900;color:#fde047;font-size:14px;display:flex;align-items:center;gap:6px;">
            <span>⌨️ CÀI ĐẶT NÚT ĐIỀU KHIỂN & BÍ KÍP COMBO</span>
          </div>
          <div style="display:flex;gap:6px;">
            <button id="mnKbReset" class="mini-btn">↺ Mặc Định</button>
            <button id="mnKbClose" class="primary" style="padding:4px 14px;font-size:11.5px;">✓ Xong</button>
          </div>
        </div>

        <div class="mn-modal-body">
          <div>
            <div class="mn-sec-title">🎮 Gán Phím (Click vào nút để đổi)</div>
            <div class="mn-kb-grid">
              ${renderItem('left')}
              ${renderItem('right')}
              ${renderItem('jump')}
              ${renderItem('down')}
              ${renderItem('attack')}
              ${renderItem('block')}
              ${renderItem('dodge')}
              ${renderItem('grapple')}
              ${renderItem('sk0')}
              ${renderItem('sk1')}
              ${renderItem('sk2')}
              ${renderItem('sk3')}
              ${renderItem('sk4')}
              ${renderItem('sk5')}
            </div>
          </div>

          <div>
            <div class="mn-sec-title">📖 Bí Kíp Võ Công & Tổ Hợp Combo</div>
            <div class="mn-combo-box">
              <div class="mn-combo-row">
                <div class="mn-combo-input">[S] + [L] hoặc [I] (Áp sát &lt;95px)</div>
                <div class="mn-combo-desc">🥋 <b>Nhu Thuật Bẻ Tay / Bẻ Chân</b> (Armbar & Leglock siết gãy xương sàn đấu).</div>
              </div>
              <div class="mn-combo-row">
                <div class="mn-combo-input">[S] + [L] (Ở cự ly xa hơn)</div>
                <div class="mn-combo-desc">🦶 <b>Quét Chân</b> làm đối thủ trượt ngã sấp mặt.</div>
              </div>
              <div class="mn-combo-row">
                <div class="mn-combo-input">[W] + [L] (Dưới đất) / [L] (Trên không)</div>
                <div class="mn-combo-desc">💥 <b>Đấm móc hất tung</b> bay lên trời / <b>Phi cước đạp ngực</b> (Dropkick).</div>
              </div>
              <div class="mn-combo-row">
                <div class="mn-combo-input">[Tiến A/D] + [L]</div>
                <div class="mn-combo-desc">🐂 <b>Húc vai Bát Cực</b> / <b>Đẩy Sumo</b> lao người húc văng đối thủ.</div>
              </div>
              <div class="mn-combo-row">
                <div class="mn-combo-input">[I] (Phím Túm khi áp sát)</div>
                <div class="mn-combo-desc">🤼 <b>Quật Suplex, Túm Ném, Bẻ Cổ</b> hoặc <b>Ngồi Đấm Mặt</b> khi địch ngã.</div>
              </div>
              <div class="mn-combo-row">
                <div class="mn-combo-input">[K] + [L] (Đỡ + Đánh)</div>
                <div class="mn-combo-desc">🤕 <b>Cụng Đầu</b> (Headbutt) làm địch choáng váng.</div>
              </div>
              <div class="mn-combo-row">
                <div class="mn-combo-input">[J] rồi nhấp [L] ngay</div>
                <div class="mn-combo-desc">⚡ <b>Lướt Phản Công</b> chớp nhoáng sau khi né.</div>
              </div>
              <div class="mn-combo-row">
                <div class="mn-combo-input">Nhấp [L] liên tục (L - L - L)</div>
                <div class="mn-combo-desc">🥊 <b>Combo liên hoàn 3 đòn</b> (Đấm thẳng → Móc → Đá xoay).</div>
              </div>
            </div>
          </div>
        </div>
      </div>
    `;

    m.querySelectorAll('[data-bind]').forEach(btn => {
      btn.onclick = e => {
        e.stopPropagation();
        this._listeningAction = btn.dataset.bind;
        this.renderKeybindsModal();
      };
    });

    m.querySelector('#mnKbReset').onclick = () => {
      if (!confirm('Đặt lại toàn bộ phím điều khiển về mặc định?')) return;
      this.keys = { ...this.DEFAULT_KEYS };
      this.saveKeybinds();
      this.renderKeybindsModal();
      this.updateDockLabels();
    };

    m.querySelector('#mnKbClose').onclick = () => {
      this.closeKeybindsModal();
    };
  },

  enter(opts) {
    this.init();
    this.ensureUI();
    this.active = true;
    this.autoFallback = false;
    this.touchUI = opts && typeof opts.touch === 'boolean' ? opts.touch : this.detectTouch();
    this.clearInputs();
    if ($('btnToggleToolbar')) $('btnToggleToolbar').style.display = 'none';
    if ($('gameToolbar')) { $('gameToolbar').classList.remove('visible'); $('gameToolbar').inert = true; }
    if (typeof menuOverlay !== 'undefined') menuOverlay.classList.add('hidden');
    if ($('startOverlay')) $('startOverlay').classList.add('hidden');
    this.syncTopBar();
    this.uiEl.classList.add('show');
    if (typeof startMatch === 'function' && (!opts || opts.autoStart !== false)) {
      startMatch();
    } else {
      this.assignFighters();
      this.renderSkillButtons();
    }
  },

  exit() {
    this.active = false;
    this.autoFallback = false;
    this.clearInputs();
    this.closeKeybindsModal();
    for (const f of fighters) {
      if (f && f.pluginData) f.pluginData._manual = null;
    }
    if (this.uiEl) this.uiEl.classList.remove('show');
    if ($('btnToggleToolbar')) $('btnToggleToolbar').style.display = '';
  },

  shouldHideToolbar() { return true; },
  shouldLockDragNode() { return true; },
  onUpdateTick(rawDt) {
    this.updateSkillButtons(rawDt);
    return false;
  },
  onMenuStartButton() {
    if (typeof menuOverlay !== 'undefined') menuOverlay.classList.add('hidden');
    this.clearInputs();
    startMatch();
    return true;
  },
  onMatchEnded() {
    return false;
  },
};

ModeManager.register('manual', ManualMode);