'use strict';

const ModeManager = {
  modes: new Map(),
  activeId: null,
  get activeMode() { return this.get(this.activeId); },
  register(id, mode) {
    if (!id || !mode || this.modes.has(id)) throw new Error('Invalid or duplicate mode: ' + id);
    this.modes.set(id, mode);
    return mode;
  },
  get(id) { return this.modes.get(id) || null; },
  isActive(id) { return this.activeId === id; },
  enter(id, opts) {
    const mode = this.get(id);
    if (!mode) throw new Error('Unknown mode: ' + id);
    if (this.activeId === id) return mode;
    this.exit();
    this.activeId = id;
    try { if (mode.enter) mode.enter(opts); }
    catch (err) { this.activeId = null; throw err; }
    return mode;
  },
  exit() {
    const mode = this.activeMode;
    this.activeId = null;
    if (mode && mode.exit) mode.exit();
  },
  call(hook, ...args) {
    const mode = this.activeMode;
    return mode && typeof mode[hook] === 'function' ? mode[hook](...args) : undefined;
  },
  isFriendly(a, b) { return this.call('isFriendly', a, b) === true; },
  shouldSkipSaveConfigs() { return this.call('shouldSkipSaveConfigs') === true; },
  shouldHideToolbar() { return this.call('shouldHideToolbar') === true; },
  shouldLockDragNode() { return this.call('shouldLockDragNode') === true; },
  getParticleCap() { return this.call('getParticleCap'); },
  shouldDisableGlow() { return this.call('shouldDisableGlow') === true; },
  onUpdateTick(dt) { return this.call('onUpdateTick', dt) === true; },
  onGetCamera(dt) { return this.call('onGetCamera', dt) || null; },
  onDrawBackdrop(ctx) { return this.call('onDrawBackdrop', ctx) === true; },
  onDrawWorldOverlay(ctx) { this.call('onDrawWorldOverlay', ctx); },
  onSortFighters(list) { return this.call('onSortFighters', list) || list; },
  onDrawFighterWrapper(ctx, f) { return this.call('onDrawFighterWrapper', ctx, f) === true; },
  onDrawHUD(ctx) { return this.call('onDrawHUD', ctx) === true; },
  onMatchEnded() { return this.call('onMatchEnded') === true; },
  onPointerDown(e, p) { return this.call('onPointerDown', e, p) === true; },
  onPointerMove(e, p) { this.call('onPointerMove', e, p); },
  onPointerUp(e) { this.call('onPointerUp', e); },
  onWheel(e) { this.call('onWheel', e); },
  onBeforeLaunchMatch() { return this.call('onBeforeLaunchMatch'); },
  onMenuStartButton() { return this.call('onMenuStartButton') === true; }
};
