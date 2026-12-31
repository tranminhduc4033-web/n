'use strict';

// ==========================================================
// AI_BRAIN.JS - NÃO AI + GIỚI HẠN NHẢY/LƯỚT + TƯ THẾ KHÓA CHI (ARMBAR/LEGLOCK)
// ==========================================================
(() => {
  if (typeof Fighter === 'undefined') return;

  const _origPickTarget = Fighter.prototype.pickTarget;
  const _origUpdateAI = Fighter.prototype.updateAI;
  const _origApplyRagdoll = Fighter.prototype.applyActiveRagdoll;
  const _origJump = Fighter.prototype.jump;

  function isSpecialLocked(f, allowLock = false) {
    if (!f || f.dead) return true;
    if (f.stun > 0 || f.absoluteStunTimer > 0 || f.freezeTimer > 0 || f.beingTkBy) return true;
    if (f.inCocoon || f.inIronMaiden || f.webSnaredTimer > 0 || f.pinnedWallTimer > 0) return true;
    if (f.netTimer > 0 || f.vineTimer > 0 || f.trappedBy || f.ridingDragon || f.spiderCeilMode) return true;
    if (f.bloodGodActive || f.godActive || f.trueGodActive || f.demonKingActive || f.portalGodActive) return true;
    if (f.werewolfActive || f.wolfMaulTimer > 0 || f.wallBreakStep > 0 || f.auraFarmTimer > 0) return true;
    if (f.chargeTimer > 0 || f.sleepTimer > 0 || f.cryTimer > 0 || f.confuseTimer > 0 || f.eatTarget) return true;
    if ((!allowLock && f.lockTimer > 0) || f.tkTimer > 0 || f.suplexTimer > 0 || f.biteTimer > 0 || f.grabTimer > 0) return true;
    if (f.swingTimer > 0 || f.collarTimer > 0 || f.mountTimer > 0 || f.defyDashTimer > 0 || f.defyParryTimer > 0) return true;
    if (f.divineBowAimTimer > 0 || musicBoxTimer > 0 || (focusCam && focusCam.fighter === f)) return true;
    const pd = f.pluginData;
    if (pd && (pd._horse || pd._moto || pd._zFull || pd._msTransformed || pd._tdRole)) return true;
    return false;
  }

  function ensureBrain(f) {
    if (f._brain) return f._brain;
    const ps = f.personality || 'balanced';
    let aggro = rand(0.84, 1.26);
    let patience = rand(0.75, 1.32);
    let react = rand(0.07, 0.14);

    if (ps === 'hothead' || ps === 'reckless' || ps === 'strong') {
      aggro *= 1.35; patience *= 0.45; react = rand(0.09, 0.16);
    } else if (ps === 'cautious' || ps === 'timid') {
      aggro *= 0.74; patience *= 1.40; react = rand(0.05, 0.11);
    } else if (ps === 'sly' || ps === 'arrogant') {
      aggro *= 0.94; patience *= 1.20; react = rand(0.06, 0.12);
    } else if (ps === 'hyper') {
      aggro *= 1.18; patience *= 0.65; react = rand(0.05, 0.11);
    }
    if (f.style === 'ninjutsu' || f.style === 'boxing' || f.style === 'wingchun') react *= 0.8;

    f._brain = {
      seed: rand(0, 6.283),
      aggroBias: aggro,
      patienceBias: patience,
      reactionDelay: react,
      reactionTimer: 0,
      tactic: (f.id % 2 === 1 || aggro >= 1.05) ? 'ENGAGE' : 'STALK',
      tacticTimer: rand(0.18, 0.55),
      defendCd: rand(0.15, 0.50),
      stalkStandoff: 0,
      idleStallTimer: 0,
    };
    return f._brain;
  }

  function getLiveOpp(f, all) {
    const c = f._cachedTarget;
    if (c && !c.dead) {
      if (c.isDragonProxy && c.dragonRef && !c.dragonRef.dead) {
        const dr = c.dragonRef;
        c.hip.x = dr.x; c.hip.y = dr.y;
        c.chest.x = dr.x; c.chest.y = dr.y - 16;
        c.head.x = dr.headX; c.head.y = dr.headY;
        return c;
      }
      if (!c.isDragonProxy && fighters.includes(c)) return c;
    }
    return all.find(o => o.id === f.targetId && !o.dead) || null;
  }

  function getRealMeleeReach(f, oppScale = f.scale) {
    const w = f.getWeapon();
    const arVal = f.stat('attackRange');
    const extM = arVal < 0 ? clamp(1 + arVal / 42, 0.35, 1) : (1 + Math.min(1.6, arVal / 95));
    const minMelee = 44 * f.scale + oppScale * 16;
    if (w.type === 'melee' && w.id !== 'none') {
      return Math.max(minMelee, (64 * extM + w.range * 0.72) * f.scale);
    }
    return Math.max(minMelee, 66 * extM * f.scale);
  }

  function clampBodyVel(f, maxVx, maxUpVy = null) {
    for (const n of f.nodes) {
      let vx = n.x - n.ox;
      let vy = n.y - n.oy;
      if (maxVx !== null && Math.abs(vx) > maxVx) vx = Math.sign(vx) * maxVx;
      if (maxUpVy !== null && vy < maxUpVy) vy = maxUpVy;
      n.ox = n.x - vx;
      n.oy = n.y - vy;
    }
  }

  function findBlockingObstacle(f, dir) {
    if (!dir || isGravityRoom) return null;
    const s = f.scale;
    const hx = f.hip.x, hy = f.hip.y;
    const boxes = typeof drawnWalls !== 'undefined' ? [...platforms, ...drawnWalls] : platforms;
    for (const p of boxes) {
      if (p.destroyed || p.wall || p.ceil || p.lava) continue;
      if (p.h < 65) continue;
      if (hy + 40 * s <= p.y + 4 || f.head.y - f.head.r >= p.y + p.h) continue;
      const edgeX = dir > 0 ? p.x : (p.x + p.w);
      const gap = (edgeX - (hx + dir * 12 * s)) * dir;
      if (gap >= -12 * s && gap <= 26 * s && (hx - (p.x + p.w * 0.5)) * dir < 0) {
        return { dir, wallX: edgeX, topY: p.y };
      }
    }
    return null;
  }

  function hasBarrierBetween(a, b) {
    if (!a || !b || a.dead || b.dead) return false;
    const minX = Math.min(a.chest.x, b.chest.x);
    const maxX = Math.max(a.chest.x, b.chest.x);
    const minY = Math.min(a.chest.y, b.chest.y);
    const maxY = Math.max(a.hip.y, b.hip.y);
    const boxes = typeof drawnWalls !== 'undefined' ? [...platforms, ...drawnWalls] : platforms;
    for (const p of boxes) {
      if (p.destroyed || p.wall || p.ceil || p.lava || p.h < 65) continue;
      const cx = p.x + p.w * 0.5;
      if (cx > minX && cx < maxX && maxY > p.y + 6 && minY < p.y + p.h) return true;
    }
    return false;
  }

  // 1. Vá separateBodies: chống lướt xuyên qua nhau & chống kẹp chồng sát tường
  if (typeof separateBodies === 'function') {
    separateBodies = function() {
      const linked = (a, b) =>
        a.biteTarget === b || a.wolfMaulTarget === b || a.grabTarget === b || a.mountTarget === b ||
        a.suplexTarget === b || a.swingTarget === b || a.collarTarget === b || a.lockTarget === b;

      for (let i = 0; i < fighters.length; i++) {
        for (let j = i + 1; j < fighters.length; j++) {
          const a = fighters[i], b = fighters[j];
          if (a.dead || b.dead || a.ridingDragon || b.ridingDragon || linked(a, b) || linked(b, a)) continue;
          if (a.wallBreakStep > 0 || b.wallBreakStep > 0) continue;
          if (a.state === 'SLIDE' || b.state === 'SLIDE') continue;
          if (a.state === 'VAULT' || b.state === 'VAULT') continue;
          if (Math.abs(a.hip.y - b.hip.y) > 64 * Math.max(a.scale, b.scale)) continue;

          let dx = b.hip.x - a.hip.x;
          const md = 16 * (a.scale + b.scale);
          if (Math.abs(dx) < md) {
            if (Math.abs(dx) < 0.5) dx = (a.id < b.id ? 1 : -1) * 0.5;
            const dir = Math.sign(dx);
            const overlap = md - Math.abs(dx);

            let shareA = 0.5, shareB = 0.5;
            const pad = 36;
            if (a.hip.x < WALL_L + pad || b.hip.x < WALL_L + pad) {
              if (dir > 0) { shareA = 0.1; shareB = 0.9; }
              else { shareA = 0.9; shareB = 0.1; }
            } else if (a.hip.x > WALL_R - pad || b.hip.x > WALL_R - pad) {
              if (dir > 0) { shareA = 0.9; shareB = 0.1; }
              else { shareA = 0.1; shareB = 0.9; }
            }

            const push = overlap * 0.45;
            a.hip.x -= dir * push * shareA * 2;
            a.chest.x -= dir * push * shareA * 0.8;
            b.hip.x += dir * push * shareB * 2;
            b.chest.x += dir * push * shareB * 0.8;
            if (a.freezeTimer > 0) { a.hip.ox -= dir * push * shareA * 2; a.chest.ox -= dir * push * shareA * 0.8; }
            if (b.freezeTimer > 0) { b.hip.ox += dir * push * shareB * 2; b.chest.ox += dir * push * shareB * 0.8; }

            const avx = a.hip.x - a.hip.ox;
            const bvx = b.hip.x - b.hip.ox;
            if (avx * dir > 0.5) a.hip.ox = a.hip.x - avx * 0.65;
            if (bvx * dir < -0.5) b.hip.ox = b.hip.x - bvx * 0.65;
          }
        }
      }
    };
  }

  // 2. Vá jump(): KHÔNG cộng dồn vận tốc bay cũ & giới hạn độ cao nhảy hợp lý
  Fighter.prototype.jump = function(vx, vy) {
    if (this.jumpCooldown > 0) return;
    // Triệt tiêu đà bay lên đang có trước khi nhảy để không bao giờ cộng dồn bay lên trần
    for (const n of this.nodes) {
      const curVy = n.y - n.oy;
      if (curVy < -1.0) n.oy = n.y + 1.0;
    }
    const maxVx = clamp(vx, -10.5, 10.5);
    const maxVy = clamp(vy, -15.5, -5.5);
    if (_origJump) {
      _origJump.call(this, maxVx, maxVy);
    } else {
      for (const n of this.nodes) addV(n, maxVx * 0.45, maxVy * 0.94);
      if (!isGravityRoom) spawnParts(this.hip.x, this.hip.y + 44 * this.scale, 'rgba(203,213,225,0.68)', 7, 3.8, 16, 4);
    }
    this.jumpCooldown = Math.max(this.jumpCooldown || 0, 1.05);
  };

  Fighter.prototype.pickTarget = function(all) {
    const res = _origPickTarget.call(this, all);
    this._cachedTarget = res || null;
    return res;
  };

  // 3. Thay trySmartAIActions: hết spam né/block & nhảy bừa
  Fighter.prototype.trySmartAIActions = function(opp, all, d, absDx, dy, grounded, nw) {
    if (!opp || this.dead || this.stun > 0 || this.absoluteStunTimer > 0) return false;
    const b = ensureBrain(this);

    if (this.personality !== 'reckless' && this.state === 'RUN' && b.defendCd <= 0) {
      const threat = projectiles.find(p =>
        p.owner !== this && !Registry.isFriendly(this, p.owner) &&
        dist(p.x, p.y, this.chest.x, this.chest.y) < 165 &&
        Math.hypot(p.vx, p.vy) > 6 &&
        ((this.chest.x - p.x) * p.vx + (this.chest.y - p.y) * p.vy) > 0
      );
      if (threat) {
        b.defendCd = rand(0.7, 1.2);
        if (this.getWeapon().blockBonus && this.posture > 25 && Math.random() < 0.5) {
          this.state = 'BLOCK'; this.stateTimer = 0.34; this.guardActiveTime = 0;
          return true;
        }
        if (this.aiEvasiveCd <= 0 && Math.random() < clamp(this.stat('dodgeRate') / 100 + 0.15, 0.15, 0.65)) {
          this.aiEvasiveCd = 3.0;
          this.state = 'DODGE'; this.dodgeDur = 0.28; this.stateTimer = 0.28;
          this.dodgeDir = threat.vx >= 0 ? 1 : -1;
          for (const n of this.nodes) addV(n, this.dodgeDir * 6.5, grounded ? -4.5 : -1.5);
          return true;
        }
      }
    }

    if (grounded && !isGodLike(this) && this.jumpCooldown <= 0) {
      const bad = hazards.find(h =>
        (h.kind === 'firePuddle' || h.kind === 'banana' || h.kind === 'glue') &&
        Math.sign(h.x - this.hip.x) === this.facing &&
        Math.abs(h.x - this.hip.x) < 88
      );
      if (bad && Math.random() < 0.35) {
        this.jump(this.facing * 6.8, -9.8);
        return true;
      }
    }
    return false;
  };

  // 4. Nâng cấp UpdateAI
  Fighter.prototype.updateAI = function(all, dt) {
    if (typeof ManualMode !== 'undefined' && ManualMode.isControlling(this)) { _origUpdateAI.call(this, all, dt); return; }
    const b = ensureBrain(this);
    b.defendCd = Math.max(0, b.defendCd - dt);

    // Xử lý đang khóa chi (armlock / leglock): giữ nạn nhân nằm xuống sàn cùng mình
    if (this.lockTimer > 0 && this.lockTarget && !this.lockTarget.dead && this.stun <= 0 && koTimer <= 0 && winnerText === '') {
      const wasLock = this.lockTimer;
      _origUpdateAI.call(this, all, dt);
      const t = this.lockTarget;
      if (t && !t.dead && !isGravityRoom) {
        const sy = Math.min(FLOOR, getSurf(this.hip.x, this.hip.y));
        t.hip.y = Math.max(t.hip.y, sy - 16 * (t.scale || 1));
      }
      if (wasLock > 0 && this.lockTimer <= 0) {
        // Nhả khóa -> đứng dậy mượt
        this.getupTimer = Math.max(this.getupTimer || 0, 0.22);
      }
      return;
    }

    if (b._obsClimb && (this.stun > 0 || this.freezeTimer > 0 || koTimer > 0 || winnerText !== '' || isSpecialLocked(this, false))) {
      b._obsClimb = null;
    }

    if (isSpecialLocked(this, false) || koTimer > 0 || winnerText !== '') {
      _origUpdateAI.call(this, all, dt);
      return;
    }

    // Đang bám leo cột / vật cản giữa sân
    if (b._obsClimb) {
      b._obsClimb.timer -= dt;
      this.hurtFlash = Math.max(0, this.hurtFlash - dt * 4);
      this.jumpCooldown = Math.max(0, this.jumpCooldown - dt);
      this.phase += dt * 11 * Math.max(0.6, this.stat('speed'));
      const oc = b._obsClimb;
      const drifted = Math.abs(this.hip.x - oc.wallX) > 64 * this.scale;
      if (this.stun > 0 || this.freezeTimer > 0 || oc.timer <= 0 || isGravityRoom || drifted || (!this.canUse('lArm') && !this.canUse('rArm'))) {
        b._obsClimb = null;
      } else {
        this.facing = oc.dir;
        this.state = 'RUN';
        if (this.hip.y <= oc.topY - 34 * this.scale) {
          b._obsClimb = null;
          for (const n of this.nodes) {
            n.ox = n.x; n.oy = n.y;
            addV(n, oc.dir * 9.5, -6.5);
          }
          this.jumpCooldown = 0.7;
        }
        return;
      }
    }

    if (!['RUN', 'IDLE', 'WALL_CLIMB'].includes(this.state) && this.stateTimer <= 0) {
      this.state = 'RUN';
      this.comboCount = 0;
    }

    const opp = this.pickTarget(all);
    if (!opp) {
      _origUpdateAI.call(this, all, dt);
      return;
    }

    const s = this.scale;
    const dx = opp.hip.x - this.hip.x;
    const dy = opp.hip.y - this.hip.y;
    const d = Math.hypot(dx, dy);
    const absDx = Math.abs(dx);
    const curWep = this.getWeapon();
    const isMelee = curWep.type !== 'ranged' || !this.canUse('rArm');
    const grounded = this.isGrounded();
    const nw = this.nearWall();

    if (opp.state === 'ATTACK' && d < 140 * s) b.reactionTimer += dt;
    else b.reactionTimer = 0;

    if (this.timeSinceHit > 2.0 && (!opp.timeSinceHit || opp.timeSinceHit > 2.0)) b.idleStallTimer += dt;
    else b.idleStallTimer = 0;

    if (isMelee && this.state === 'RUN') {
      b.tacticTimer -= dt;

      const oppBrain = opp._brain;
      if (b.tactic === 'STALK' && oppBrain && oppBrain.tactic === 'STALK') {
        b.stalkStandoff += dt;
        if (b.stalkStandoff > 0.35 && (b.aggroBias > oppBrain.aggroBias || (b.aggroBias === oppBrain.aggroBias && this.id < opp.id))) {
          b.tactic = 'ENGAGE'; b.tacticTimer = rand(0.8, 1.4); b.stalkStandoff = 0;
        }
      } else b.stalkStandoff = 0;

      if (b.idleStallTimer > 2.0) {
        b.tactic = 'ENGAGE'; b.tacticTimer = 1.2;
      } else if (b.tactic === 'STALK') {
        if (absDx < getRealMeleeReach(this, opp.scale || 1) * 0.95 || (opp.state === 'RUN' && opp.cooldown > 0.12 && absDx < 115 * s)) {
          b.tactic = 'PRESSURE'; b.tacticTimer = rand(0.7, 1.3);
          this.cooldown = Math.min(this.cooldown, 0.04);
        } else if (b.tacticTimer <= 0) {
          b.tactic = 'ENGAGE'; b.tacticTimer = rand(0.85, 1.6);
        }
      } else if (b.tacticTimer <= 0) {
        if (opp.stun > 0 || opp.posture < 35 || opp.hp < opp.totalMaxHp() * 0.35 || this.personality === 'reckless' || this.personality === 'hothead') {
          b.tactic = 'PRESSURE'; b.tacticTimer = rand(0.8, 1.5);
        } else if (absDx > 95 * s && absDx < 185 * s && Math.random() < clamp(0.28 * b.patienceBias, 0.12, 0.50)) {
          b.tactic = 'STALK'; b.tacticTimer = rand(0.28, 0.58);
        } else if (absDx < 85 * s && this.cooldown > 0.16 && nw === 0 && Math.random() < clamp(0.24 * b.patienceBias, 0.10, 0.42)) {
          b.tactic = 'BAIT_BACK'; b.tacticTimer = rand(0.22, 0.40);
        } else {
          b.tactic = 'ENGAGE'; b.tacticTimer = rand(0.75, 1.45);
        }
      }

      this.commitTimer = 0.5;
      if (b.tactic === 'STALK') this.commitMode = 'HOLD';
      else if (b.tactic === 'BAIT_BACK') this.commitMode = 'RETREAT';
      else this.commitMode = 'RUSH';
    }

    // Nhặt vũ khí rơi
    if (this.weaponId === 'none' && matchConfig.dropWeapons && droppedWeapons.length > 0 && this.canUse('rArm') && Registry.canPickupWeapon(this) && this.state === 'RUN') {
      let bestDw = null, bestDist = 230;
      for (const dw of droppedWeapons) {
        if (dw.pickupCd > 0) continue;
        const dd = dist(this.hip.x, this.hip.y, dw.x, dw.y);
        if (dd < bestDist) { bestDist = dd; bestDw = dw; }
      }
      if (bestDw && (bestDist < d * 1.15 || d > 95 * s)) {
        const wDir = bestDw.x >= this.hip.x ? 1 : -1;
        this.facing = wDir;
        addV(this.hip, wDir * (grounded ? 0.9 : 0.4) * Math.min(3.5, this.stat('speed')), 0);
      }
    }

    if (!isMelee && nw !== 0 && d < 200 * s && d > 50 * s && grounded && this.jumpCooldown <= 0) {
      this.jump(-nw * 8.5, -10.0);
    }

    const runDir = Math.sign(dx) || this.facing;
    const obs = (this.state === 'RUN' && this.stun <= 0) ? findBlockingObstacle(this, runDir) : null;
    if (obs && (opp.hip.x - obs.wallX) * obs.dir >= -8) {
      if (this.hip.y - obs.topY < 90 * s && grounded && this.jumpCooldown <= 0) {
        this.jump(obs.dir * 7.5, -13.5);
        return;
      }
      if (this.canUse('lArm') && this.canUse('rArm')) {
        b._obsClimb = { dir: obs.dir, wallX: obs.wallX, topY: obs.topY, timer: 2.8 };
        this.facing = obs.dir;
        this.stateTimer = 0;
        return;
      }
      if (grounded && this.jumpCooldown <= 0) {
        this.jump(obs.dir * 7.5, -14.5);
        return;
      }
    }

    const prevState = this.state;
    const prevStun = this.stun;
    const prevAttackHit = this.attackHit;
    const prevVault = this.state === 'VAULT';
    const prevEvasiveCd = this.aiEvasiveCd || 0;

    _origUpdateAI.call(this, all, dt);

    if (hasBarrierBetween(this, opp) && (this.state === 'ATTACK' || this.state === 'BLOCK')) {
      this.state = 'RUN';
      this.stateTimer = 0;
      this.cooldown = 0.14;
      if (prevState !== 'ATTACK' && !grounded) clampBodyVel(this, null, -3.5);
    }

    // Chặn tự ý leo tường khi đang đánh ngang dưới đất (trừ Người Nhện / WallAmbush)
    if (prevState === 'RUN' && this.state === 'WALL_CLIMB' && !this.skills.has('manSpider') && !obs && dy >= -75 * s) {
      this.state = 'RUN';
      this.stateTimer = 0;
      if (grounded && this.jumpCooldown <= 0 && nw !== 0) this.jump(-nw * 6.5, -7.8);
    }

    // Chặn Vault sát tường hoặc Vault khi địch đang trên không
    if (!prevVault && this.state === 'VAULT') {
      const oppNearWall = opp.hip.x < WALL_L + 85 || opp.hip.x > WALL_R - 85;
      if (oppNearWall || !opp.isGrounded() || prevEvasiveCd > 0) {
        this.state = 'RUN';
        this.stateTimer = 0;
        this.vaultTarget = null;
      } else {
        this.aiEvasiveCd = 3.0;
      }
    }

    // Chặn Slide / Dodge spam quá đà
    if (prevState === 'RUN' && this.state === 'SLIDE') {
      if (prevEvasiveCd > 0) { this.state = 'RUN'; this.stateTimer = 0; }
      else this.aiEvasiveCd = 3.0;
    }

    if (prevState === 'RUN' && (this.state === 'BLOCK' || this.state === 'DODGE') && prevStun <= 0) {
      const hasIncomingProj = projectiles.some(p => p.owner !== this && !Registry.isFriendly(this, p.owner) && dist(p.x, p.y, this.chest.x, this.chest.y) < 165);
      const shouldCancelSpam = !hasIncomingProj && (b.defendCd > 0 || b.reactionTimer < b.reactionDelay || d > 118 * s || (this.state === 'DODGE' && prevEvasiveCd > 0));
      if (shouldCancelSpam) {
        this.state = 'RUN';
        this.stateTimer = 0;
      } else {
        b.defendCd = rand(0.7, 1.2);
        if (this.state === 'DODGE') this.aiEvasiveCd = 3.0;
      }
    }

    // Kiểm tra đòn đánh cận chiến: chống đấm gió & hãm đà trượt
    if (this.state === 'ATTACK' && (prevState !== 'ATTACK' || (prevAttackHit && !this.attackHit))) {
      const lungeTypes = ['dropKick', 'obeseCrush', 'shoulderRam', 'sumoPush'];
      if (!lungeTypes.includes(this.attackType)) {
        const realReach = getRealMeleeReach(this, opp.scale || 1) + (opp.scale || 1) * 14;
        const vGap = Math.abs(opp.chest.y - this.chest.y);
        if (absDx > realReach || vGap > 74 * Math.max(s, opp.scale || 1)) {
          this.state = 'RUN';
          this.stateTimer = 0;
          this.cooldown = 0.14;
          if (prevState !== 'ATTACK' && !grounded) clampBodyVel(this, null, -3.5);
          b.tactic = 'ENGAGE';
          this.commitMode = 'RUSH';
          if (vGap > 74 * Math.max(s, opp.scale || 1) && opp.chest.y < this.chest.y && grounded && this.jumpCooldown <= 0 && absDx < 160 * s) {
            this.jump(Math.sign(dx || this.facing) * 6.0, -9.8);
          }
        } else {
          if (Math.abs(dx) > 3) {
            this.facing = dx >= 0 ? 1 : -1;
            this.facingFlipCd = 0;
          }
          const vx = this.hip.x - this.hip.ox;
          this.hip.ox = this.hip.x - clamp(vx, -2.2 * s, 2.2 * s);
          // Kiềm lực bay lên của uppercut để không tích đà bay lên trần
          const vy = this.hip.y - this.hip.oy;
          if (vy < -3.2) clampBodyVel(this, 4.5 * s, -3.2);
        }
      }
    }

    if (this.stuckTimer > 0.65 && grounded && this.jumpCooldown <= 0 && this.canUse('lLeg') && this.canUse('rLeg')) {
      this.jump((dx >= 0 ? 1 : -1) * 6.5, -9.2);
      this.stuckTimer = 0;
    }
  };

  // 5. ApplyActiveRagdoll: Tư thế Armbar / Leglock NẰM BẺ CHI + Chống lướt nhanh & nhảy quá cao
  Fighter.prototype.applyActiveRagdoll = function(all) {
    const opp = getLiveOpp(this, all);
    const s = this.scale;
    const f = this.facing;
    const hx = this.hip.x, hy = this.hip.y;
    const k = Math.min(0.24, 0.2 * clamp(1 / clamp(softness, 0.35, 2.2), 0.45, 2.0));

    // --- TƯ THẾ CHUẨN NHU THUẬT / ĐÔ VẬT: NẰM XUỐNG SÀN BẺ TAY / BẺ CHÂN ---
    if (this.lockTimer > 0 && this.lockTarget && !this.lockTarget.dead && !isSpecialLocked(this, true)) {
      const t = this.lockTarget;
      const ts = t.scale || 1;
      const matY = isGravityRoom ? hy : Math.min(FLOOR, getSurf(hx, hy)) - 10 * s;
      const crank = Math.sin(simTime * 24) * 3.2 * s;
      const isArm = this.lockPart === 'lArm' || this.lockPart === 'rArm';

      // Người bẻ chi nằm ngửa sát sàn
      pullW(this.hip, hx, matY, 0.36, 0.26);
      pullRel(this.chest, this.hip, hx - f * 24 * s, matY - 6 * s, 0.32, 0.26, 0.35);
      pullRel(this.head, this.chest, this.chest.x - f * 14 * s, this.chest.y - 5 * s, 0.30, 0.25, 0.3);

      if (isArm) {
        // Thế Armbar: Nạn nhân nằm ngửa bên cạnh, 2 chân người đánh kẹp qua ngực nạn nhân, 2 tay kéo ngược tay nạn nhân
        pullW(t.hip, hx + f * 30 * s, matY, 0.34, 0.24);
        pullW(t.chest, hx + f * 24 * s, matY - 4 * ts, 0.30, 0.24);
        pullW(t.head, hx + f * 38 * s, matY - 4 * ts, 0.26, 0.22);

        const targetHand = this.lockPart === 'lArm' ? t.lHand : t.rHand;
        const targetElbow = this.lockPart === 'lArm' ? t.lElbow : t.rElbow;
        const gripX = hx + f * 2 * s - crank * 0.4;
        const gripY = matY - 22 * s - Math.abs(crank);

        pullW(targetElbow, hx + f * 14 * s, matY - 12 * s, 0.38, 0.22);
        pullW(targetHand, gripX, gripY, 0.44, 0.22);

        if (this.canUse('lArm')) pullW(this.lHand, gripX, gripY, 0.42, 0.24);
        if (this.canUse('rArm')) pullW(this.rHand, gripX - f * 4 * s, gripY + 3 * s, 0.42, 0.24);
        if (this.canUse('lLeg')) {
          pullW(this.lKnee, hx + f * 18 * s, matY - 14 * s, 0.32, 0.22);
          pullW(this.lFoot, hx + f * 26 * s, matY + 2 * s, 0.34, 0.24);
        }
        if (this.canUse('rLeg')) {
          pullW(this.rKnee, hx + f * 24 * s, matY - 18 * s, 0.32, 0.22);
          pullW(this.rFoot, hx + f * 34 * s, matY - 6 * s, 0.34, 0.24);
        }
      } else {
        // Thế Leglock: Nạn nhân nằm duỗi người ra xa, người đánh kẹp chân vào đùi và ôm cổ chân nạn nhân vặn ngược
        pullW(t.hip, hx + f * 48 * s, matY, 0.34, 0.24);
        pullW(t.chest, hx + f * 76 * s, matY - 2 * ts, 0.28, 0.24);
        pullW(t.head, hx + f * 94 * s, matY - 3 * ts, 0.25, 0.22);

        const targetFoot = this.lockPart === 'lLeg' ? t.lFoot : t.rFoot;
        const targetKnee = this.lockPart === 'lLeg' ? t.lKnee : t.rKnee;
        const gripX = hx + f * 8 * s;
        const gripY = matY - 20 * s + crank;

        pullW(targetKnee, hx + f * 26 * s, matY - 10 * s, 0.38, 0.22);
        pullW(targetFoot, gripX, gripY, 0.44, 0.22);

        if (this.canUse('lArm')) pullW(this.lHand, gripX, gripY, 0.42, 0.24);
        if (this.canUse('rArm')) pullW(this.rHand, gripX + f * 4 * s, gripY + 3 * s, 0.42, 0.24);
        if (this.canUse('lLeg')) pullW(this.lFoot, hx + f * 34 * s, matY + 2 * s, 0.34, 0.24);
        if (this.canUse('rLeg')) pullW(this.rFoot, hx + f * 38 * s, matY - 8 * s, 0.34, 0.24);
      }
      return;
    }

    const b = ensureBrain(this);
    if (b._obsClimb && !isSpecialLocked(this, false)) {
      const oc = b._obsClimb;
      const s = this.scale, dir = oc.dir;
      const climbSpd = 6.2 * Math.max(0.6, this.stat('speed'));
      const targetHipY = Math.max(oc.topY - 36 * s, this.hip.y - climbSpd);
      pullW(this.hip, oc.wallX - dir * 18 * s, targetHipY, 0.30, 0.28);
      for (const n of this.nodes) addV(n, 0, -(lowGravity ? 0.22 : 0.56));
      pullRel(this.chest, this.hip, this.hip.x + dir * 5 * s, this.hip.y - 32 * s, 0.24, 0.25, 0.2);
      pullRel(this.head, this.chest, this.chest.x + dir * 6 * s, this.chest.y - 20 * s, 0.24, 0.25, 0.15);
      const cp = this.phase * 1.9, wx = oc.wallX - dir * 4;
      if (this.canUse('lArm')) pullW(this.lHand, wx, this.chest.y - 16 * s + Math.sin(cp) * 16 * s, 0.24, 0.25);
      if (this.canUse('rArm')) pullW(this.rHand, wx, this.chest.y - 16 * s + Math.sin(cp + Math.PI) * 16 * s, 0.24, 0.25);
      if (this.canUse('lLeg')) pullW(this.lFoot, wx, this.hip.y + 18 * s + Math.sin(cp + Math.PI) * 14 * s, 0.24, 0.25);
      if (this.canUse('rLeg')) pullW(this.rFoot, wx, this.hip.y + 18 * s + Math.sin(cp) * 14 * s, 0.24, 0.25);
      return;
    }

    const isProxyTarget = !!(opp && opp.isDragonProxy);
    _origApplyRagdoll.call(this, all);

    if (isSpecialLocked(this, false) || !opp || opp.dead) return;
    const oppDx = Math.abs(opp.hip.x - hx);

    // Chống kẹt chân trên mép bục/cột khi hông đã bước ra ngoài
    if (!isGravityRoom && this.state === 'RUN' && this.stun <= 0) {
      const syLedge = Math.min(FLOOR, getSurf(hx, hy));
      if (syLedge >= FLOOR - 2) {
        const highFoot = [this.lFoot, this.rFoot].find(ft => ft.onGround && ft.y < FLOOR - 24);
        if (highFoot && hy > highFoot.y - 38 * s) {
          pullY(this.hip, highFoot.y - 48 * s, 0.24, 0.26);
          addV(this.hip, f * 1.4, -0.6);
          addV(highFoot, f * 2.4, -3.2);
        }
      }
    }

    // Chống đứng đơ khi target là Rồng/Pet
    if (isProxyTarget && this.state === 'RUN' && this.commitMode !== 'HOLD' && oppDx > 48 * s) {
      const md = this.commitMode === 'RETREAT' ? -f : f;
      addV(this.hip, md * (this.isGrounded() ? 0.95 : 0.4) * Math.min(3.5, this.stat('speed')), 0);
    }

    // Giới hạn tốc độ chạy / lướt / nhảy (chỉ áp dụng khi KHÔNG bị địch đánh văng)
    if (this.hurtFlash <= 0.22) {
      const spdMult = Math.min(2.5, this.stat('speed'));
      if (this.state === 'RUN') {
        const maxRunVx = 4.6 * spdMult * clamp(s, 0.72, 1.4);
        clampBodyVel(this, maxRunVx, this.jumpCooldown > 0.55 ? -15.0 : null);
        // Phanh nhẹ khi vào tầm đánh để không lướt xuyên nhau
        if (this.commitMode === 'RUSH' && oppDx < 76 * s) {
          const vx = this.hip.x - this.hip.ox;
          const maxApp = clamp((oppDx - 28 * s) * 0.11, 0.6, 3.8) * s;
          if (vx * f > maxApp) this.hip.ox = this.hip.x - f * maxApp;
        }
      } else if (this.state === 'SLIDE' || this.state === 'DODGE' || this.state === 'VAULT') {
        const maxDashVx = 6.6 * Math.min(2.0, spdMult);
        const maxUp = this.state === 'VAULT' ? -7.5 : -5.2;
        clampBodyVel(this, maxDashVx, maxUp);
        if (this.state === 'VAULT' && this.hip.y < opp.head.y - 34 * (opp.scale || 1)) {
          const vy = this.hip.y - this.hip.oy;
          if (vy < -1.5) this.hip.oy = this.hip.y + 1.5;
        }
        if (this.isGrounded() && (this.state === 'SLIDE' || this.state === 'DODGE')) {
          const vx = this.hip.x - this.hip.ox;
          this.hip.ox = this.hip.x - vx * 0.91;
        }
      }
    }

    // Tư thế nhử đòn (STALK / HOLD)
    if (this.state === 'RUN' && this.commitMode === 'HOLD') {
      const b = ensureBrain(this);
      const bob = Math.sin(simTime * 7.5 + b.seed) * 2.5 * s;
      const sway = Math.cos(simTime * 4.5 + b.seed) * 3.0 * s;
      if (this.style === 'boxing' || this.style === 'muaythai') {
        if (this.canUse('lArm')) pullRel(this.lHand, this.chest, this.chest.x + f * 18 * s, this.chest.y - 16 * s + bob, k * 1.1, 0.24, 0.2);
        if (this.canUse('rArm')) pullRel(this.rHand, this.chest, this.chest.x + f * 22 * s, this.chest.y - 11 * s - bob, k * 1.1, 0.24, 0.2);
      } else if (this.style === 'ninjutsu') {
        if (this.canUse('lArm')) pullRel(this.lHand, this.chest, this.chest.x - f * 22 * s, this.chest.y + 8 * s, k, 0.24, 0.2);
        if (this.canUse('rArm')) pullRel(this.rHand, this.chest, this.chest.x + f * 18 * s, this.chest.y - 4 * s + bob, k, 0.24, 0.2);
      } else if (this.style === 'drunken') {
        pullRel(this.chest, this.hip, hx + sway, hy - 33 * s, k, 0.24, 0.25);
        if (this.canUse('rArm')) pullRel(this.rHand, this.chest, this.chest.x + f * 20 * s, this.chest.y - 10 * s + sway, k, 0.22, 0.2);
      } else if (this.style === 'baji') {
        if (this.canUse('lArm')) pullRel(this.lHand, this.chest, this.chest.x + f * 25 * s + sway * 0.5, this.chest.y - 4 * s + bob, k * 0.85, 0.2, 0.10);
        if (this.canUse('rArm')) pullRel(this.rHand, this.chest, this.chest.x - f * 6 * s - sway * 0.5, this.chest.y - 10 * s - bob, k * 0.85, 0.2, 0.10);
      } else {
        if (this.canUse('lArm')) pullRel(this.lHand, this.chest, this.chest.x + f * 21 * s, this.chest.y - 8 * s + bob, k, 0.22, 0.2);
        if (this.canUse('rArm')) pullRel(this.rHand, this.chest, this.chest.x + f * 12 * s, this.chest.y + 3 * s - bob, k, 0.22, 0.2);
      }
      if (this.isGrounded() && oppDx > 68 * s && oppDx < 190 * s) {
        addV(this.hip, Math.sin(simTime * 3.8 + b.seed) * 0.35 * f, 0);
      }
    }

    // Nhắm đòn theo độ cao thực tế của đối thủ
    if (this.state === 'ATTACK' && oppDx < 145 * s) {
      const arVal = this.stat('attackRange');
      const extM = arVal < 0 ? clamp(1 + arVal / 42, 0.35, 1) : (1 + Math.min(1.6, arVal / 95));
      const aimReach = 48 * s * clamp(extM, 0.72, 1.35);
      const t = 1 - this.stateTimer / Math.max(0.05, this.attackDur);
      if (t > 0.14 && t < 0.78) {
        const oppLow = !opp.isDragonProxy && opp.canUse && !opp.canUse('lLeg') && !opp.canUse('rLeg');
        const targetY = (opp.sleepTimer > 0 || opp.stun > 0 || oppLow) ? (opp.hip.y - 4 * (opp.scale || 1)) : opp.chest.y;
        const useR = this.canUse('rArm'), aH = useR ? this.rHand : this.lHand;
        const useRF = this.canUse('rLeg'), aF = useRF ? this.rFoot : this.lFoot;

        if (['jab', 'slap', 'wolfClaw', 'divinePierce', 'bloodSpear'].includes(this.attackType) && (useR ? this.canUse('rArm') : this.canUse('lArm'))) {
          const dyArm = clamp(targetY - this.chest.y, -34 * s, 34 * s);
          pullRel(aH, this.chest, this.chest.x + f * aimReach, this.chest.y + dyArm, k * 1.5, 0.24, 0.2);
        } else if (this.attackType === 'uppercut' || this.attackType === 'launchUpper') {
          const dyUp = clamp((opp.head ? opp.head.y : opp.chest.y) - this.chest.y, -46 * s, 20 * s);
          pullRel(aH, this.chest, this.chest.x + f * 36 * s, this.chest.y + dyUp, k * 1.6, 0.24, 0.2);
        } else if (['kick', 'spinKick'].includes(this.attackType)) {
          const dyLeg = clamp(targetY - this.hip.y, -42 * s, 36 * s);
          pullRel(aF, this.hip, hx + f * 52 * s, hy + dyLeg, k * 1.5, 0.24, 0.25);
        }
      }
    }
  };
})();