'use strict';

// Sao chép vào thư mục chế độ mới và đổi mã đăng ký.
const TemplateMode = {
  enter(opts) {},
  exit() {},
  onUpdateTick(rawDt) { return false; },
  onGetCamera(rawDt) { return null; },
  onDrawBackdrop(ctx) { return false; },
  onDrawWorldOverlay(ctx) {},
  onSortFighters(list) { return list; },
  onDrawFighterWrapper(ctx, fighter) { return false; },
  onDrawHUD(ctx) { return false; },
  onMatchEnded() { return false; },
  onPointerDown(e, worldPos) { return false; },
  onPointerMove(e, worldPos) {},
  onPointerUp(e) {},
  onWheel(e) {},
  onBeforeLaunchMatch() {},
  onMenuStartButton() { return false; }
};
ModeManager.register('template', TemplateMode);
