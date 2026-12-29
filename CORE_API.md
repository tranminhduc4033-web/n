# Core API

JavaScript cổ điển dùng chung phạm vi toàn cục. Thứ tự tải nằm trong index.html.
Các tệp được mở trực tiếp qua file://. Không dùng import, export hoặc fetch.

## Tọa độ và trạng thái
- W, H: kích thước khung tọa độ chuẩn.
- FLOOR, CEIL: giới hạn mặt đất và trần.
- WALL_L, WALL_R: giới hạn ngang của sân.
- ctx: CanvasRenderingContext2D của canvas.
- fighters: danh sách Fighter hiện tại.
- dragons: sinh vật bay đang hoạt động.
- projectiles: đạn và vật thể bay.
- hazards: vùng ảnh hưởng trong sân.
- particles, rings: hiệu ứng hình ảnh.
- simTime: thời gian mô phỏng.
- matchConfig: cấu hình trận.
- fighterConfigs: cấu hình các đấu sĩ.
- focusCam: trạng thái cảnh quay đặc biệt.
- camX, camY, camZoom: camera hiện tại.

## Hàm dùng chung
- Fighter: tạo đấu sĩ từ cấu hình và vị trí.
- Dragon: sinh vật đồng hành trong trận.
- dealDamage: xử lý sát thương và các hook liên quan.
- spawnRing: tạo vòng hiệu ứng.
- spawnParts: tạo hạt hiệu ứng.
- buildMap: dựng sân theo mã bản đồ.
- startMatch: khởi tạo trận từ cấu hình hiện tại.
- makeCfg: tạo cấu hình đấu sĩ theo chỉ số vị trí.
- calcConfigPoints: tính điểm cấu hình.
- getSavedPresets: đọc cấu hình đã lưu.
- renderMenu: cập nhật menu cấu hình.
- VFX.skill(id, data): kích hoạt VFX thuần hình ảnh cho blink, dashSlash, swap, stealWeapon/stealArmor, erase, taunt, wallBreaker và iceAge; tự đăng ký các hook vẽ/chiến đấu.

## ModeManager
- register(id, mode): đăng ký một đối tượng chế độ.
- enter(id, opts): thoát chế độ cũ rồi mở chế độ mới.
- exit(): đóng chế độ đang hoạt động.
- get(id): lấy đối tượng đã đăng ký.
- isActive(id): kiểm tra mã chế độ.
- activeId, activeMode: mã và đối tượng đang hoạt động.
- enter(opts), exit(): vòng đời tùy chọn của chế độ.
- isFriendly(a, b): trả true khi hai đấu sĩ là đồng minh.
- shouldSkipSaveConfigs(): bỏ lưu cấu hình tạm.
- shouldHideToolbar(): ẩn thanh công cụ chung.
- shouldLockDragNode(): chặn kéo điểm vật lý.
- getParticleCap(): giới hạn hạt hoặc undefined để dùng mặc định.
- shouldDisableGlow(): tắt đổ sáng khi cần.
- onUpdateTick(rawDt): true nếu chế độ xử lý cập nhật.
- onGetCamera(rawDt): trả { x, y, zoom } hoặc null.
- onDrawBackdrop(ctx): true nếu đã vẽ nền.
- onDrawWorldOverlay(ctx): vẽ vật thể bổ sung.
- onSortFighters(list): trả danh sách theo thứ tự vẽ.
- onDrawFighterWrapper(ctx, f): true nếu đã vẽ đấu sĩ.
- onDrawHUD(ctx): true nếu đã vẽ HUD.
- onMatchEnded(): true nếu đã xử lý kết thúc.
- onPointerDown(e, worldPos): true nếu đã xử lý.
- onPointerMove(e, worldPos), onPointerUp(e), onWheel(e): sự kiện nhập liệu.
- onContextMenu(e): xử lý menu chuột phải.
- onBeforeLaunchMatch(): gọi trước khi tạo trận.
- onMenuStartButton(): true nếu đã xử lý nút bắt đầu.

## Registry
- registerWeapon, registerArmor, registerSkill, registerGod: đăng ký nội dung.
- registerModule: đăng ký hook dùng chung.
- isFriendly(a, b): kiểm tra quan hệ đồng minh.
- runOnStartMatch: khởi tạo trạng thái plugin.
- runInitFighter: khởi tạo dữ liệu đấu sĩ.
- runCalcStat, runCalcScale: tính chỉ số và kích thước.
- runUpdateAI, runUpdatePassive: cập nhật hành vi.
- runApplyRagdoll: áp dụng lực điều khiển ragdoll.
- runOnAttackSwing, runFireRanged: xử lý đòn đánh.
- runPickHitPart, runOnIncomingDamage: xử lý điểm trúng và sát thương.
- runOnBlock, runOnDodge: xử lý phòng thủ.
- runOnHit, runOnKill, runOnDeath: xử lý kết quả đòn đánh.
- runUpdateWorld: cập nhật đối tượng trong sân.
- runDrawBackground, runDrawWorld: vẽ nền và thế giới.
- runDrawFighter, runDrawWeapon: vẽ đấu sĩ và vũ khí.
- runDrawCutscene, runFocusCamDone: xử lý cảnh quay.
- runGetHUDTags: lấy nhãn trên HUD.
- isGodActive, isWaitingRevive, isZeroGrav: truy vấn trạng thái.
- isMinorStunImmune, getActivePets: truy vấn miễn choáng và thú.
- canPickupWeapon, runPowerScore: kiểm tra nhặt và tính điểm.

## Quy ước
- Chế độ chỉ gọi API sau khi toàn bộ script đã tải.
- Hook trả false khi không xử lý để Core dùng hành vi mặc định.
- Luôn cân bằng ctx.save và ctx.restore.
- Không thay đổi thuật toán vật lý hay AI khi thêm chế độ.
- Tách dữ liệu riêng vào thư mục chế độ.
- Đăng ký chế độ sau khi khai báo đối tượng.
- Dùng ModeManager.enter để chuyển chế độ.
- Dùng ModeManager.exit để dọn trạng thái.
- Kiểm tra node --check và node tests/smoke.cjs sau thay đổi.

## Luồng tải và vòng đời

1. config.js khai báo dữ liệu, hằng số và trạng thái chung.
2. registry.js khai báo bộ đăng ký nội dung.
3. mode_manager.js khai báo bộ điều phối chế độ.
4. physics.js cung cấp các phép tính vật lý.
5. entities.js định nghĩa đấu sĩ và hiệu ứng cơ bản.
6. vfx.js đăng ký VFX tập trung và hook trực quan.
7. skills.js xử lý các cơ chế kỹ năng.
8. ai.js cập nhật quyết định chiến đấu.
9. render.js cung cấp các hàm vẽ Canvas.
10. points.js tính chi phí cấu hình.
11. Các plugin trong content đăng ký với Registry.
12. Các chế độ đăng ký với ModeManager.
13. menu_ui.js khai báo MenuUI.
14. main.js gắn sự kiện và khởi động vòng lặp.

## Hợp đồng hook chế độ

- enter nhận tùy chọn do nơi gọi truyền vào.
- exit dọn giao diện và trạng thái tạm trước khi chuyển chế độ.
- Chế độ mặc định có activeId bằng null.
- Các hook không được khai báo sẽ dùng hành vi mặc định.
- onUpdateTick chỉ trả true khi cần bỏ bước mô phỏng mặc định.
- rawDt tính bằng giây và đã được giới hạn ở vòng lặp.
- onGetCamera trả tọa độ thế giới và hệ số zoom.
- onDrawBackdrop trả true để bỏ vẽ sân mặc định.
- onDrawWorldOverlay chạy trước hiệu ứng thế giới.
- onSortFighters có thể trả bản sao đã sắp xếp.
- onDrawFighterWrapper chịu trách nhiệm vẽ nếu trả true.
- onDrawHUD chạy khi không có cảnh quay tập trung.
- onMatchEnded trả true để ngăn xử lý kết thúc mặc định.
- onPointerDown nhận vị trí đã đổi sang tọa độ thế giới.
- onWheel có thể gọi preventDefault khi cần.
- onBeforeLaunchMatch chạy trước khi tạo trận.
- onMenuStartButton trả true nếu đã xử lý nút bắt đầu.
- shouldLockDragNode chỉ chặn thao tác kéo điểm mặc định.
- getParticleCap trả undefined để dùng giới hạn đồ họa chung.
- shouldDisableGlow chỉ điều chỉnh hiệu ứng đổ sáng.

## Thêm chế độ

1. Sao chép template_mode.js vào thư mục chế độ mới.
2. Đổi tên đối tượng và mã đăng ký thành mã duy nhất.
3. Thêm script vào index.html trước menu_ui.js và main.js.
4. Gắn nút chọn chế độ với ModeManager.enter.
5. Khi trở về màn hình chung gọi ModeManager.exit.
6. Dùng Registry để đăng ký nội dung và hook chiến đấu.
7. Thêm _LINK.md trong thư mục mới để ghi phụ thuộc.
8. Chạy kiểm tra cú pháp và smoke test.

## Giới hạn kiểm thử

- tests/smoke.cjs dùng DOM và Canvas giả lập.
- Kiểm thử này phát hiện lỗi tải và nhiều lỗi khi chạy.
- Nó không xác nhận hình ảnh, âm thanh hoặc thao tác thật.
- Kiểm tra thủ công qua file:// vẫn cần thiết khi đổi UI.
