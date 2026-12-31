# AI_RULES - HƯỚNG DẪN & QUY TẮC DÀNH CHO AI KHI SỬA CODE(Chú Ý: Không quá khắt khe như luật này. Có thể lỏng hơn một chút)

## 1. Tổng quan dự án
- Game: Stickman Physics Auto-Battler (HTML5 Canvas + JavaScript thuần).
- Chạy local trực tiếp bằng cách nháy đúp `index.html` (giao thức `file://`).

## 2. Quy tắc BẮT BUỘC
1. **KHÔNG dùng ES Modules (`type="module"`, `import`, `export`).** Mọi file JS đều load qua thẻ `<script src="...">` truyền thống trong `index.html` để tránh lỗi CORS.
2. **KHÔNG tự ý sửa logic cũ** (cân bằng sát thương, vật lý Verlet, giao diện, cơ chế đang chạy tốt) nếu không được yêu cầu rõ ràng.
3. **KHÔNG nhồi tính năng mới (vũ khí, skill, thần/boss mới) vào `js/core/ai.js` hay `js/core/render.js`.** Mọi nội dung mới phải viết thành file riêng trong `js/content/` và đăng ký qua `Registry`.
4. **An toàn cú pháp:** Luôn kiểm tra kỹ dấu ngoặc `{}` và không dùng `return` sớm làm kẹt vòng lặp game / AI.

## 3. Cấu trúc thư mục
- `index.html`: File chạy chính, quản lý thứ tự load `<script>`.
- `js/registry.js`: Trạm đăng ký Plugin (`weapons`, `skills`, `gods`) và các hook (`runUpdateAI`, `runDrawFighter`, `runOnHit`, `canPickupWeapon`).
- `js/core/`: Các file lõi (`config.js`, `physics.js`, `entities.js`, `skills.js`, `ai.js`, `render.js`, `main.js`). (Chừa chỗ cho `input.js` và `tournament.js` sau này).
- `js/content/`:
  - `weapons/`: Mỗi vũ khí mới 1 file `.js` riêng.
  - `gods/`: Mỗi vị thần/boss mới 1 file `.js` riêng.
  - `skills/`: Mỗi skill mới 1 file `.js` riêng.

## 4. Thứ tự load `<script>` trong `index.html`
1. `js/core/config.js`
2. `js/registry.js`
3. `js/core/physics.js`
4. `js/core/entities.js`
5. `js/core/skills.js`
6. `js/core/ai.js`
7. `js/core/render.js`
8. *(Tất cả file plugin trong `js/content/...`)*
9. `js/core/main.js` (luôn nằm cuối cùng)

## 5. Cách thêm nội dung mới (Plugin Pattern)
- Khi được yêu cầu thêm Vũ khí / Thần / Skill mới:
  1. Tạo 1 file mới trong `js/content/{weapons|gods|skills}/ten_file.js`.
  2. Dùng `Registry.registerWeapon({...})`, `Registry.registerGod({...})` hoặc `Registry.registerSkill({...})`.
  3. Gói toàn bộ biến phụ vào trong object/hook để tránh trùng biến toàn cục.
  4. Nhắc người dùng thêm đúng 1 thẻ `<script src="js/content/..."></script>` vào mục (8) trong `index.html` (hoặc tự thêm nếu có quyền sửa file).