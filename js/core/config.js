'use strict';

// ==========================================================
// CONFIG.JS - DỮ LIỆU, CHỈ SỐ, PRESET, TOÁN VÀ ÂM THANH
// ==========================================================
const COLORS = [
  { main: '#38bdf8', acc: '#bae6fd', name: 'Xanh dương' },
  { main: '#fb7185', acc: '#fecdd3', name: 'Đỏ hồng' },
  { main: '#fbbf24', acc: '#fef08a', name: 'Vàng' },
  { main: '#c084fc', acc: '#e9d5ff', name: 'Tím' },
  { main: '#34d399', acc: '#a7f3d0', name: 'Xanh lá' },
  { main: '#fb923c', acc: '#fed7aa', name: 'Cam' },
  { main: '#e2e8f0', acc: '#ffffff', name: 'Trắng' },
];

const MARTIAL_STYLES = [
  { id: 'free', name: 'Tự do' },
  { id: 'boxing', name: 'Boxing' },
  { id: 'karate', name: 'Karate' },
  { id: 'taekwondo', name: 'Taekwondo' },
  { id: 'jujutsu', name: 'Nhu thuật' },
  { id: 'muaythai', name: 'Muay Thai' },
  { id: 'wingchun', name: 'Vịnh Xuân' },
  { id: 'drunken', name: 'Túy Quyền' },
  { id: 'capoeira', name: 'Capoeira' },
  { id: 'sumo', name: 'Sumo' },
  { id: 'wrestling', name: 'Đô vật' },
  { id: 'baji', name: 'Bát Cực Quyền' },
  { id: 'ninjutsu', name: 'Ninjutsu' },
];

const PERSONALITIES = [
  { id: 'balanced', name: 'Cân bằng', desc: 'Lối đánh mặc định, linh hoạt công thủ.' },
  { id: 'timid', name: 'Nhút nhát', desc: 'Hay né/lùi khi <50% HP, chuộng vũ khí xa (+10% né, +8% chạy, -5% dame).' },
  { id: 'strong', name: 'Mạnh mẽ', desc: 'Hiếu chiến, hiếm lùi, thích đánh combo (+10% dame, +12% kháng bay, -8% né).' },
  { id: 'reckless', name: 'Liều mạng', desc: 'Bỏ phòng thủ, <50% HP hóa điên (+12% tốc đánh, +18% dame khi yếu, -15% thủ).' },
  { id: 'cautious', name: 'Thận trọng', desc: 'Chăm đỡ đòn (BLOCK), chờ phản công (+15% thủ, hồi posture nhanh, -5% chạy).' },
  { id: 'hothead', name: 'Nóng nảy', desc: 'Lao thẳng ngay, spam chiêu cực nhanh (+16% tốc đánh, +10% CDR, -10% chính xác).' },
  { id: 'sly', name: 'Khôn lỏi', desc: 'Nhắm đứa yếu máu, ham nhặt/cướp đồ (+10% tỉ lệ crit, +10% chạy, -8% max HP).' },
  { id: 'tough', name: 'Lì đòn', desc: 'Không biết lùi, trụ vững khó hất văng (+25% kháng bay, +20% kháng choáng, -10% chạy).' },
  { id: 'hyper', name: 'Hiếu động', desc: 'Nhảy & lộn liên tục, thích bám tường đá bay (+15% chạy, -6% chính xác).' },
  { id: 'arrogant', name: 'Tự cao', desc: 'Hay khựng lại cà khịa khi địch yếu (+25% dame crit).' },
];
const PMAP = Object.fromEntries(PERSONALITIES.map(p => [p.id, p]));

const PART_KEYS = ['head', 'torso', 'lArm', 'rArm', 'lLeg', 'rLeg'];
const PART_LABELS = {
  head: 'Đầu',
  torso: 'Thân',
  lArm: 'Tay trái',
  rArm: 'Tay phải',
  lLeg: 'Chân trái',
  rLeg: 'Chân phải',
};
const PART_RATIOS = {
  torso: 0.32,
  lLeg: 0.16,
  rLeg: 0.16,
  head: 0.14,
  lArm: 0.11,
  rArm: 0.11,
};

const ARMORS = [
  { id: 'none', name: 'Không giáp', parts: [], dur: 0, dmgRed: 0, spdPen: 0, atkSpdPen: 0, color: '#64748b', acc: '#94a3b8' },
  { id: 'protective', name: 'Đồ bảo hộ', parts: ['head', 'lArm', 'rArm', 'lLeg', 'rLeg'], dur: 3, dmgRed: 0.15, spdPen: 0, atkSpdPen: 0, color: '#facc15', acc: '#1e293b' },
  { id: 'riceCooker', name: 'Nồi cơm điện', parts: ['head'], dur: 5, dmgRed: 0.22, spdPen: 0.10, atkSpdPen: 0, color: '#f8fafc', acc: '#94a3b8' },
  { id: 'wood', name: 'Gỗ / Carton', parts: PART_KEYS, dur: 1, dmgRed: 0.06, spdPen: 0, atkSpdPen: 0, color: '#b47b44', acc: '#78350f' },
  { id: 'timeBombArmor', name: 'Giáp Bom Hẹn Giờ', parts: PART_KEYS, dur: 4, dmgRed: 0.08, spdPen: 0, atkSpdPen: 0, bomb: true, color: '#dc2626', acc: '#fde047' },
  { id: 'thorn', name: 'Giáp gai', parts: PART_KEYS, dur: 7, dmgRed: 0.20, spdPen: 0.05, atkSpdPen: 0, reflect: 0.20, color: '#15803d', acc: '#86efac' },
  { id: 'spring', name: 'Giáp Lò Xo', parts: PART_KEYS, dur: 16, dmgRed: 0.18, spdPen: -0.12, atkSpdPen: 0, bouncy: true, color: '#22c55e', acc: '#fde047' },
  { id: 'jetpack', name: 'Giáp Phản Lực', parts: ['torso', 'lLeg', 'rLeg'], dur: 14, dmgRed: 0.20, spdPen: -0.05, atkSpdPen: 0, jetpack: true, color: '#0284c7', acc: '#f97316' },
  { id: 'iron', name: 'Giáp sắt', parts: PART_KEYS, dur: 15, dmgRed: 0.42, spdPen: 0.12, atkSpdPen: 0.05, color: '#94a3b8', acc: '#e2e8f0' },
  { id: 'samurai', name: 'Giáp Samurai', parts: PART_KEYS, dur: 13, dmgRed: 0.34, spdPen: 0.04, atkSpdPen: -0.10, critBonus: 10, color: '#b91c1c', acc: '#fbbf24' },
  { id: 'energy', name: 'Giáp năng lượng', parts: PART_KEYS, dur: 30, dmgRed: 1.0, absorbPhys: true, breakShock: 0.10, spdPen: 0.28, atkSpdPen: 0.25, color: '#0284c7', acc: '#7dd3fc' },
  { id: 'heavy', name: 'Giáp Hạng Nặng', parts: PART_KEYS, dur: 45, dmgRed: 0.65, spdPen: 0.46, atkSpdPen: 0.40, color: '#334155', acc: '#f59e0b' },
  { id: 'cloak', name: 'Áo choàng tàng hình', parts: ['torso'], dur: 1, dmgRed: 0, spdPen: 0, atkSpdPen: 0, invisible: true, color: '#4c1d95', acc: '#c084fc' },
  { id: 'ironman', name: 'Giáp Kim Loại Cao Cấp', parts: PART_KEYS, dur: 22, dmgRed: 0.45, spdPen: 0, atkSpdPen: -0.08, mech: true, color: '#b91c1c', acc: '#facc15' },
];
const AMAP = Object.fromEntries(ARMORS.map(a => [a.id, a]));

const WEAPONS = [
  { id: 'none', name: 'Tay không', type: 'melee', range: 0, dmg: 1, kb: 1, cd: 0, color: '#94a3b8' },
  { id: 'stick', name: 'Que gỗ', type: 'melee', range: 38, dmg: 0.92, kb: 1.05, cd: 0.30, color: '#b47b44' },
  { id: 'dagger', name: 'Dao găm', type: 'melee', range: 28, dmg: 1.18, kb: 0.80, cd: 0.20, critBonus: 18, color: '#cbd5e1' },
  { id: 'knuckles', name: 'Tay đấm gấu', type: 'melee', range: 14, dmg: 1.28, kb: 1.15, cd: 0.22, critBonus: 20, color: '#f59e0b' },
  { id: 'slipper', name: 'Dép tổ ong', type: 'melee', range: 24, dmg: 1.05, kb: 1.55, cd: 0.28, throwable: true, color: '#fde047' },
  { id: 'pan', name: 'CHẢO', type: 'melee', range: 36, dmg: 1.14, kb: 1.65, cd: 0.38, deflect: true, color: '#334155' },
  { id: 'hammer', name: 'Búa Tạ', type: 'melee', range: 52, dmg: 1.85, kb: 2.10, cd: 0.62, heavy: true, color: '#64748b' },
  { id: 'chainsaw', name: 'Cưa Máy', type: 'melee', range: 50, dmg: 0.28, kb: 0.35, cd: 0.09, rapid: true, color: '#ef4444' },
  { id: 'stunBaton', name: 'Dùi Cui Điện', type: 'melee', range: 38, dmg: 0.88, kb: 0.70, cd: 0.42, stunBaton: true, color: '#38bdf8' },
  { id: 'shield', name: 'Khiên', type: 'melee', range: 26, dmg: 0.38, kb: 0.95, cd: 0.48, blockBonus: true, color: '#64748b' },
  { id: 'mirror', name: 'Gương Phản Chiếu', type: 'melee', range: 28, dmg: 0.45, kb: 0.90, cd: 0.45, reflectRanged: true, color: '#7dd3fc' },
  { id: 'shortSword', name: 'Kiếm ngắn', type: 'melee', range: 46, dmg: 1.25, kb: 1.05, cd: 0.32, color: '#e2e8f0' },
  { id: 'longSword', name: 'Kiếm dài', type: 'melee', range: 64, dmg: 1.48, kb: 1.32, cd: 0.46, color: '#f8fafc' },
  { id: 'holySword', name: 'Thánh Kiếm', type: 'melee', range: 78, dmg: 2.35, kb: 1.50, cd: 0.28, critBonus: 30, holy: true, divine: true, color: '#fef08a' },
  { id: 'divineShield', name: 'Thánh Thuẫn', type: 'melee', range: 36, dmg: 1.15, kb: 1.45, cd: 0.36, blockBonus: true, holy: true, divine: true, color: '#facc15' },
  { id: 'divineSpear', name: 'Thánh Thương', type: 'melee', range: 88, dmg: 2.15, kb: 1.55, cd: 0.28, critBonus: 100, holy: true, divine: true, color: '#fde68a' },
  { id: 'scythe', name: 'Lưỡi hái', type: 'melee', range: 70, dmg: 1.55, kb: 1.20, cd: 0.48, critBonus: 15, pull: true, color: '#a855f7' },
  { id: 'spear', name: 'Thương', type: 'melee', range: 78, dmg: 1.22, kb: 1.25, cd: 0.42, lift: true, color: '#d97706' },
  { id: 'staff', name: 'Gậy phép', type: 'melee', range: 54, dmg: 0.88, kb: 0.95, cd: 0.38, mpCdr: true, color: '#38bdf8' },
  { id: 'pencil', name: 'Bút chì', type: 'ranged', range: 500, dmg: 0.60, kb: 0.50, cd: 1.80, color: '#facc15' },
  { id: 'snakeGun', name: 'Súng bắn rắn', type: 'ranged', range: 420, dmg: 0.35, kb: 0.40, cd: 1.30, color: '#4ade80' },
  { id: 'shuriken', name: 'Shuriken', type: 'ranged', range: 480, dmg: 0.90, kb: 0.85, cd: 0.46, color: '#cbd5e1' },
  { id: 'shrinkGun', name: 'Súng thu nhỏ bộ phận', type: 'ranged', range: 470, dmg: 0.45, kb: 0.55, cd: 1.15, recoil: 2.5, color: '#e879f9' },
  { id: 'bow', name: 'Cung', type: 'ranged', range: 480, dmg: 1.15, kb: 0.95, cd: 1.05, color: '#a16207' },
  { id: 'divineBow', name: 'Thánh Cung', type: 'ranged', range: 580, dmg: 1.0, kb: 2.1, cd: 0.95, holy: true, divine: true, color: '#fef08a' },
  { id: 'pistol', name: 'Súng lục', type: 'ranged', range: 460, dmg: 0.95, kb: 0.70, cd: 0.62, recoil: 4.5, color: '#64748b' },
  { id: 'shotgun', name: 'Shotgun', type: 'ranged', range: 320, dmg: 0.62, kb: 1.15, cd: 1.28, recoil: 14.5, color: '#475569' },
  { id: 'rifle', name: 'Súng trường', type: 'ranged', range: 520, dmg: 0.78, kb: 0.65, cd: 1.05, recoil: 5.5, color: '#3f4f63' },
  { id: 'flamethrower', name: 'Súng phun lửa', type: 'ranged', range: 260, dmg: 0.35, kb: 0.25, cd: 0.12, recoil: 1.2, color: '#f97316' },
  { id: 'glueGun', name: 'Súng keo trơn', type: 'ranged', range: 420, dmg: 0.20, kb: 0.30, cd: 1.35, recoil: 2.0, color: '#a3e635' },
  { id: 'bazooka', name: 'Bazooka', type: 'ranged', range: 650, dmg: 2.35, kb: 2.20, cd: 2.55, recoil: 21, color: '#4d7c0f' },
  { id: 'nuke', name: 'Nút gọi Hạt Nhân', type: 'ranged', range: 999, dmg: 99, kb: 3.0, cd: 99, color: '#ef4444' },
];
const WMAP = Object.fromEntries(WEAPONS.map(w => [w.id, w]));

const SKILLS = [
  // THƯỜNG
  { id: 'wallAmbush', name: 'Phản công tường', cat: 'basic', mp: 0, cd: 4.0 },
  { id: 'wallBreaker', name: 'Liên hoàn vỡ sàn', cat: 'basic', mp: 20, cd: 8.5 },
  { id: 'grab', name: 'Túm quăng', cat: 'basic', mp: 0, cd: 4.5 },
  { id: 'suplex', name: 'Quật Tay', cat: 'basic', mp: 0, cd: 5.5 },
  { id: 'headbutt', name: 'Húc đầu', cat: 'basic', mp: 0, cd: 4.0 },
  { id: 'launchUpper', name: 'Đấm móc ngược', cat: 'basic', mp: 0, cd: 4.6 },
  { id: 'swingThrow', name: 'Xoay vòng ném', cat: 'basic', mp: 0, cd: 5.8 },
  { id: 'collarCrit', name: 'Túm cổ đấm Crit', cat: 'basic', mp: 0, cd: 6.5 },
  { id: 'groundPound', name: 'Ngồi đấm mặt', cat: 'basic', mp: 0, cd: 5.0 },
  { id: 'stealWeapon', name: 'Cướp vũ khí', cat: 'basic', mp: 0, cd: 6.0 },
  { id: 'stealArmor', name: 'Cướp Giáp', cat: 'basic', mp: 0, cd: 6.5 },
  { id: 'hook', name: 'Súng Móc', cat: 'basic', mp: 0, cd: 4.5 },
  { id: 'net', name: 'Lưới', cat: 'basic', mp: 0, cd: 999 },
  { id: 'chargedPunch', name: 'Đấm Tụ Lực', cat: 'basic', mp: 0, cd: 9.5 },
  { id: 'sweepDropKick', name: 'Phi Cước Quét Chân', cat: 'basic', mp: 0, cd: 2.8 },
  { id: 'bite', name: 'Cắn', cat: 'basic', mp: 0, cd: 5.2 },
  { id: 'eatCorpse', name: 'Ăn Xác', cat: 'basic', mp: 0, cd: 999, passive: true },
  { id: 'slap', name: 'Tát', cat: 'basic', mp: 0, cd: 2.5 },
  { id: 'taunt', name: 'Chửi', cat: 'basic', mp: 0, cd: 6.5 },
  { id: 'spit', name: 'Nhổ nước bọt', cat: 'basic', mp: 0, cd: 4.2 },
  { id: 'shoelace', name: 'Buộc dây giày', cat: 'basic', mp: 0, cd: 6.0 },
  { id: 'banana', name: 'Ăn chuối vứt vỏ', cat: 'basic', mp: 0, cd: 10.0 },
  { id: 'musicBox', name: 'Hộp Nhạc Nhảy', cat: 'basic', mp: 0, cd: 20.0 },
  { id: 'cry', name: 'Khóc ăn vạ', cat: 'basic', mp: 0, cd: 7.0 },
  { id: 'sleep', name: 'Ngủ', cat: 'basic', mp: 0, cd: 12.0 },
  { id: 'chairSip', name: 'Kéo ghế uống nước', cat: 'basic', mp: 0, cd: 12.0, passive: true },
  { id: 'obese', name: 'Béo phì', cat: 'basic', mp: 0, cd: 4.8 },
  { id: 'lifeButton', name: 'Nút Bấm Sinh Tử', cat: 'basic', mp: 0, cd: 999, passive: true },
  { id: 'fireball', name: 'Cầu lửa', cat: 'basic', mp: 20, cd: 3.8 },
  { id: 'meteor', name: 'Thiên Thạch', cat: 'basic', mp: 20, cd: 5.5 },
  { id: 'beam', name: 'Chưởng tia', cat: 'basic', mp: 32, cd: 5.8 },
  { id: 'groundSpikes', name: 'Gai đất', cat: 'basic', mp: 24, cd: 5.5 },
  { id: 'ice', name: 'Gai băng', cat: 'basic', mp: 24, cd: 5.5 },
  { id: 'lightning', name: 'Sét giật', cat: 'basic', mp: 26, cd: 5.2 },
  { id: 'blink', name: 'Tốc biến', cat: 'basic', mp: 18, cd: 4.0 },
  { id: 'dashSlash', name: 'Lướt chém', cat: 'basic', mp: 20, cd: 4.2 },
  { id: 'swap', name: 'Đổi chỗ', cat: 'basic', mp: 22, cd: 6.5 },
  { id: 'tornado', name: 'Lốc gió', cat: 'basic', mp: 26, cd: 6.2 },
  { id: 'shield', name: 'Khiên năng lượng', cat: 'basic', mp: 22, cd: 6.8 },
  { id: 'giantLimb', name: 'Phóng to tay/chân', cat: 'basic', mp: 18, cd: 5.5 },
  { id: 'heal', name: 'Hồi Phục', cat: 'basic', mp: 0, cd: 5.0, passive: true },

  // CAO CẤP
  { id: 'darkSphere', name: 'Hắc Cầu', cat: 'advanced', mp: 36, cd: 12.0 },
  { id: 'assassin', name: 'Ám Sát', cat: 'advanced', mp: 0, cd: 999, passive: true },
  { id: 'erase', name: 'Xóa Sổ', cat: 'advanced', mp: 12, cd: 4.5 },
  { id: 'iceAge', name: 'Kỷ băng hà', cat: 'advanced', mp: 42, cd: 20.0 },
  { id: 'gunBarrage', name: 'Triệu hồi 10 súng', cat: 'advanced', mp: 34, cd: 8.5 },
  { id: 'clone', name: 'Ảo ảnh quái vật', cat: 'advanced', mp: 26, cd: 8.5 },
  { id: 'pixelArt', name: 'Pixel Art', cat: 'advanced', mp: 26, cd: 9.5 },
  { id: 'shrink', name: 'Tí hon', cat: 'advanced', mp: 30, cd: 9.5 },
  { id: 'blackhole', name: 'Hố đen', cat: 'advanced', mp: 36, cd: 10.0 },
  { id: 'weaponUpgrade', name: 'Cường hóa vũ khí', cat: 'advanced', mp: 28, cd: 11.0 },
  { id: 'giant', name: 'Hóa khổng lồ', cat: 'advanced', mp: 34, cd: 10.5 },
  { id: 'timestop', name: 'Dừng thời gian', cat: 'advanced', mp: 42, cd: 20.0 },
  { id: 'telekinesis', name: 'Điều khiển', cat: 'advanced', mp: 38, cd: 9.5 },
  { id: 'auraFarm', name: 'Aura Farming', cat: 'advanced', mp: 0, cd: 12.0 },
  { id: 'domain', name: 'Tạo Lãnh Địa', cat: 'advanced', mp: 0, cd: 999, passive: true },
  { id: 'king', name: 'VUA', cat: 'advanced', mp: 0, cd: 999, passive: true },
  { id: 'genius', name: 'Thiên Tài', cat: 'advanced', mp: 0, cd: 999, passive: true },
  { id: 'superLuck', name: 'Siêu May Mắn', cat: 'advanced', mp: 0, cd: 999, passive: true },
  { id: 'defyHeaven', name: 'Nghịch Thiên', cat: 'advanced', mp: 0, cd: 0.5 },

  // TIẾN HÓA
  { id: 'dragonFire', name: 'Gọi Rồng Lửa', cat: 'evolution', mp: 0, cd: 999, passive: true },
  { id: 'dragonIce', name: 'Gọi Rồng Băng', cat: 'evolution', mp: 0, cd: 999, passive: true },
  { id: 'werewolf', name: 'Người Sói', cat: 'evolution', mp: 0, cd: 999, passive: true },
  { id: 'manSpider', name: 'Nhện Người', cat: 'evolution', mp: 0, cd: 999, passive: true },
  { id: 'plantMan', name: 'Người Thực Vật', cat: 'evolution', mp: 0, cd: 999, passive: true },
  { id: 'demonForm', name: 'Hóa Quỷ', cat: 'evolution', mp: 0, cd: 999, passive: true },
  { id: 'demonKing', name: 'Quỷ Vương', cat: 'evolution', mp: 0, cd: 999, passive: true },
  { id: 'isekai', name: 'Main Isekai', cat: 'evolution', mp: 0, cd: 999, passive: true },
  { id: 'unyielding', name: 'Bất Khuất', cat: 'evolution', mp: 0, cd: 999, passive: true },
  { id: 'mainAnime', name: 'Shounen Main', cat: 'evolution', mp: 0, cd: 999, passive: true },
  { id: 'godForm', name: 'Thần Nhập Xác', cat: 'evolution', mp: 0, cd: 999, passive: true },
  { id: 'trueGod', name: 'Thần', cat: 'evolution', mp: 0, cd: 999, passive: true },
  { id: 'evilGod', name: 'Ác Thần', cat: 'evolution', mp: 0, cd: 999, passive: true },
  { id: 'bloodGod', name: 'Huyết Thần', cat: 'evolution', mp: 0, cd: 999, passive: true },
  { id: 'portalGod', name: 'Hư Không Thần', cat: 'evolution', mp: 0, cd: 999, passive: true },
];
const SMAP = Object.fromEntries(SKILLS.map(s => [s.id, s]));
const DEATH_EXCL = ['unyielding', 'godForm', 'trueGod', 'evilGod', 'mainAnime', 'bloodGod', 'portalGod'];
const PET_EXCL = ['dragonFire', 'dragonIce'];
const GOD_SKILLS = ['godForm', 'trueGod', 'evilGod', 'bloodGod', 'portalGod', 'destroyGod'];
const WOLF_EXCL = ['werewolf', 'maSoi'];

const STAT_DEFS = [
  { key: 'height', label: 'Chiều cao', min: 60, max: 320, step: 1, unit: 'cm', basic: true },
  { key: 'maxHp', label: 'Max HP', min: 10, max: 10000, step: 10, unit: '', basic: true },
  { key: 'damage', label: 'Sát thương', min: 1, max: 500, step: 1, unit: '', basic: true },
  { key: 'speed', label: 'Tốc chạy', min: 0.20, max: 6.00, step: 0.05, unit: 'x', basic: true },
  { key: 'attackSpeed', label: 'Tốc đánh', min: 0.20, max: 6.00, step: 0.05, unit: 'x', basic: true },
  { key: 'defense', label: 'Phòng thủ', min: 0, max: 300, step: 1, unit: '' },
  { key: 'hpRegen', label: 'Hồi HP/s', min: 0, max: 200, step: 0.5, unit: '' },
  { key: 'mp', label: 'Max MP', min: 0, max: 2000, step: 1, unit: '' },
  { key: 'mpRegen', label: 'Hồi MP/s', min: 0, max: 200, step: 0.5, unit: '' },
  { key: 'kbResist', label: 'Kháng bay', min: 0, max: 100, step: 1, unit: '%' },
  { key: 'tenacity', label: 'Kháng choáng', min: 0, max: 100, step: 1, unit: '%' },
  { key: 'attackRange', label: 'Tầm đánh +', min: -30, max: 160, step: 1, unit: 'px' },
  { key: 'accuracy', label: 'Chính xác', min: 5, max: 100, step: 1, unit: '%' },
  { key: 'armorPen', label: 'Xuyên giáp', min: 0, max: 300, step: 1, unit: '' },
  { key: 'critRate', label: 'Tỉ lệ chí mạng', min: 0, max: 100, step: 1, unit: '%' },
  { key: 'critDamage', label: 'Dame chí mạng', min: 100, max: 1200, step: 1, unit: '%' },
  { key: 'dodgeRate', label: 'Tỉ lệ né', min: 0, max: 95, step: 1, unit: '%' },
  { key: 'cdr', label: 'Giảm hồi chiêu', min: 0, max: 95, step: 1, unit: '%' },
];

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const rand = (a, b) => a + Math.random() * (b - a);
const dist = (ax, ay, bx, by) => Math.hypot(bx - ax, by - ay);

function distToSeg(px, py, ax, ay, bx, by) {
  const dx = bx - ax;
  const dy = by - ay;
  const l2 = dx * dx + dy * dy;
  if (l2 < 1e-6) return Math.hypot(px - ax, py - ay);
  const t = clamp(((px - ax) * dx + (py - ay) * dy) / l2, 0, 1);
  return Math.hypot(px - (ax + t * dx), py - (ay + t * dy));
}

function defStats() {
  return {
    height: 170, maxHp: 300, damage: 18, speed: 1.0, attackSpeed: 1.0, defense: 10, hpRegen: 0.5,
    mp: 150, mpRegen: 16, kbResist: 15, tenacity: 15,
    attackRange: 0, accuracy: 92, armorPen: 2, critRate: 15, critDamage: 180, dodgeRate: 18, cdr: 10,
  };
}

function applyArmorSet(cfg, id) {
  cfg.armorSet = id;
  const a = AMAP[id] || AMAP.none;
  cfg.armors = {};
  for (const pk of PART_KEYS) {
    cfg.armors[pk] = a.parts.includes(pk) ? id : 'none';
  }
}

const PRESETS = {
};

function powerBadge(cfg) {
  const s = cfg.stats;
  let pts = (s.maxHp - 220) * 0.14
    + (s.damage - 14) * 2.6
    + (s.speed - 1) * 30
    + (s.attackSpeed - 1) * 34
    + (s.defense - 8) * 1.5
    + s.critRate * 0.55
    + (s.critDamage - 175) * 0.12
    + s.dodgeRate * 0.72
    + s.armorPen * 0.55
    + cfg.skills.length * 4.5;

  for (const pk of PART_KEYS) {
    const a = AMAP[cfg.armors[pk]];
    if (a && a.id !== 'none') {
      if (a.mech) pts += 12;
      else if (a.jetpack) pts += 11;
      else if (a.absorbPhys) pts += 12;
      else if (a.invisible) pts += 16;
      else pts += a.dur * 0.35;
    }
  }

  const wepPts = {
    nuke: 48, divineSpear: 88, divineShield: 84, divineBow: 80, holySword: 76,
    bazooka: 34, chainsaw: 30, stunBaton: 28, hammer: 25, shield: 22, mirror: 22,
    staff: 18, snakeGun: 20, pencil: 22, longSword: 15, scythe: 19, spear: 15,
    shotgun: 16, rifle: 16, flamethrower: 15, shuriken: 12, shrinkGun: 16, pan: 11,
    bow: 10, pistol: 8, glueGun: 7, dagger: 9, knuckles: 9, shortSword: 10,
    slipper: 7, stick: 4,
  };
  pts += wepPts[cfg.weapon] || 0;
  
  if (cfg.skills.includes('trueGod')) pts += 160;
  for (const id of ['portalGod', 'bloodGod']) if (cfg.skills.includes(id)) pts += 95;
  for (const id of ['godForm', 'evilGod', 'demonKing', 'isekai', 'king', 'superLuck', 'domain']) if (cfg.skills.includes(id)) pts += 56;
  for (const id of ['dragonFire', 'dragonIce']) if (cfg.skills.includes(id)) pts += 52;
  for (const id of ['mainAnime', 'demonForm', 'plantMan', 'werewolf', 'manSpider', 'assassin', 'unyielding', 'genius']) if (cfg.skills.includes(id)) pts += 34;
  for (const id of ['darkSphere', 'defyHeaven', 'eatCorpse', 'timestop', 'iceAge', 'erase', 'pixelArt', 'shrink', 'blackhole', 'auraFarm']) if (cfg.skills.includes(id)) pts += 20;
  
  pts += Registry.runPowerScore(cfg);
  
  const score = Math.round(pts);
  if (score < -25) return ['ĐÁY XÃ HỘI', '#1e293b', '#94a3b8', score];
  if (score < 40) return ['THƯỜNG', '#1e3a5f', '#bae6fd', score];
  if (score < 110) return ['KHÁ', '#14532d', '#bbf7d0', score];
  if (score < 190) return ['VIP', '#581c87', '#f3e8ff', score];
  if (score < 320) return ['HÀNG KHỦNG', '#7c2d12', '#fed7aa', score];
  if (score < 560) return ['THẦN THOẠI', '#854d0e', '#fef08a', score];
  if (score < 1050) return ['VƯỢT CẤP', '#701a75', '#f5d0fe', score];
  return ['QUÁI VẬT', '#7f1d1d', '#fecaca', score];
}

const NAMES = ['Xanh', 'Đỏ', 'Vàng', 'Tím'];
let fighterConfigs = [];
let copiedBuild = null;
const menuCardState = Array.from({ length: 4 }, () => ({
  search: '',
  filter: 'all',
  openArmor: false,
  openStats: false,
  openSkills: false,
}));
let matchConfig = {
  count: 2,
  mapId: 'standard',
  dropWeapons: true,
  autoRematch: true,
};

function makeCfg(i) {
  const cfg = {
    name: NAMES[i] || `P${i + 1}`,
    colorIdx: i % COLORS.length,
    style: 'free',
    personality: 'balanced',
    presetKey: '',
    weapon: 'none',
    stats: defStats(),
    skills: [],
    armorSet: 'none',
    armors: {},
  };
  applyArmorSet(cfg, 'none');
  return cfg;
}

const MAX_RAND_PTS = 50000;

function randCfg(cfg) {
  const ri = (a, b) => Math.floor(rand(a, b + 1));
  const hasPtsFn = () => typeof calcConfigPoints === 'function';
  const curPts = () => (hasPtsFn() ? calcConfigPoints(cfg) : 0);

  const rollTier = Math.random();
  const newStats = {};
  for (const d of STAT_DEFS) {
    let val;
    if (rollTier < 0.08) val = d.min + Math.random() * (d.max - d.min) * 0.14;
    else if (rollTier > 0.92) val = d.max - Math.random() * (d.max - d.min) * 0.18;
    else {
      const u = Math.random();
      const shaped = Math.random() < 0.5 ? u : (u * u);
      val = d.min + shaped * (d.max - d.min);
    }
    newStats[d.key] = clamp(Math.round(val / d.step) * d.step, d.min, d.max);
  }

  cfg.stats = newStats;
  cfg.presetKey = '';
  cfg.style = MARTIAL_STYLES[ri(0, MARTIAL_STYLES.length - 1)].id;
  cfg.personality = PERSONALITIES[ri(0, PERSONALITIES.length - 1)].id;
  cfg.weapon = 'none';
  cfg.skills = [];
  applyArmorSet(cfg, 'none');

  // 1) Nếu chỉ số nền đã vượt 50k -> kéo giảm dần cho về dưới ~28k để còn chỗ cho đồ/skill
  if (hasPtsFn()) {
    const statCap = Math.floor(MAX_RAND_PTS * 0.56);
    let guard = 0;
    while (curPts() > statCap && guard++ < 80) {
      for (const d of STAT_DEFS) {
        if (cfg.stats[d.key] > d.min) {
          const mid = d.min + (cfg.stats[d.key] - d.min) * 0.72;
          cfg.stats[d.key] = clamp(Math.round(mid / d.step) * d.step, d.min, d.max);
        }
      }
    }
  }

  // 2) Chọn vũ khí vừa ngân sách
  const wepPool = [...WEAPONS].sort(() => Math.random() - 0.5);
  for (const w of wepPool) {
    cfg.weapon = w.id;
    if (!hasPtsFn() || curPts() <= MAX_RAND_PTS) break;
    cfg.weapon = 'none';
  }

  // 3) Chọn skill ngẫu nhiên nhưng chỉ nhận nếu tổng điểm <= 50k
  let targetN;
  if (rollTier < 0.08) targetN = ri(0, 2);
  else if (rollTier > 0.92) targetN = ri(Math.floor(SKILLS.length * 0.35), Math.floor(SKILLS.length * 0.7));
  else targetN = ri(0, Math.floor(SKILLS.length * 0.55));

  const pool = [...SKILLS].sort(() => Math.random() - 0.5);
  const picked = [];
  let hasDeath = false, hasPet = false, hasPlant = false, hasWolf = false;

  for (const s of pool) {
    if (picked.length >= targetN) break;
    if (DEATH_EXCL.includes(s.id) && hasDeath) continue;
    if (PET_EXCL.includes(s.id) && hasPet) continue;
    if (WOLF_EXCL.includes(s.id) && hasWolf) continue;
    if (s.id === 'godSlayer' && (picked.includes('apostle') || picked.some(id => GOD_SKILLS.includes(id)))) continue;
    if ((s.id === 'apostle' || GOD_SKILLS.includes(s.id)) && picked.includes('godSlayer')) continue;
    if (s.id === 'stealArmor' && hasPlant) continue;
    if (s.id === 'plantMan' && picked.includes('stealArmor')) continue;

    // Thử thêm để kiểm tra giới hạn 50k (skill điểm âm luôn được phép)
    cfg.skills = [...picked, s.id];
    if (hasPtsFn() && curPts() > MAX_RAND_PTS) {
      cfg.skills = picked;
      continue;
    }

    if (DEATH_EXCL.includes(s.id)) hasDeath = true;
    if (PET_EXCL.includes(s.id)) hasPet = true;
    if (WOLF_EXCL.includes(s.id)) hasWolf = true;
    if (s.id === 'plantMan') hasPlant = true;
    picked.push(s.id);
  }
  cfg.skills = picked;

  // 4) Chọn giáp vừa ngân sách
  if (!hasPlant) {
    if (Math.random() < 0.65) {
      const armPool = [...ARMORS].sort(() => Math.random() - 0.5);
      for (const a of armPool) {
        applyArmorSet(cfg, a.id);
        if (!hasPtsFn() || curPts() <= MAX_RAND_PTS) break;
        applyArmorSet(cfg, 'none');
      }
    } else {
      cfg.armorSet = 'mixed';
      for (const k of PART_KEYS) {
        const valid = ARMORS.filter(a => a.id === 'none' || a.parts.includes(k)).sort(() => Math.random() - 0.5);
        for (const a of valid) {
          cfg.armors[k] = a.id;
          if (!hasPtsFn() || curPts() <= MAX_RAND_PTS) break;
          cfg.armors[k] = 'none';
        }
      }
    }
  }

  // 5) Chốt an toàn cuối cùng (nếu vẫn > 50k thì gỡ skill dương điểm đến khi <= 50k)
  if (hasPtsFn()) {
    while (curPts() > MAX_RAND_PTS && cfg.skills.length) {
      const idx = cfg.skills.findIndex(id => getSkillPoints(id) > 0);
      if (idx < 0) break;
      cfg.skills.splice(idx, 1);
    }
    if (curPts() > MAX_RAND_PTS) applyArmorSet(cfg, 'none');
    if (curPts() > MAX_RAND_PTS) cfg.weapon = 'none';
  }
}

for (let i = 0; i < 4; i++) fighterConfigs.push(makeCfg(i));

const PIX16 = [
  '0000001111000000',
  '0000012332100000',
  '0000144444410000',
  '0000122252210000',
  '0000122222210000',
  '0000012222100000',
  '0011111331111100',
  '0123221221223210',
  '0111111221111110',
  '0000012332100000',
  '0000012222100000',
  '0000122112210000',
  '0001221001221000',
  '0001210000121000',
  '0013210000123100',
  '0011110000111100',
];

// WEB AUDIO SYSTEM (UPGRADED v13 - Cinematic & Punchy)
let audioCtx = null;
let audioMasterGain = null;
let audioDest = null;
let sharedNoiseBuf = null;
const sfxLastTime = {};
let isAudioResuming = false;
let audioResumePromise = null;
let activeAudioVoices = 0;
const pendingSfx = new Map();
const MAX_ACTIVE_AUDIO_VOICES = 20;

function reserveAudioVoice(node) {
  if (activeAudioVoices >= MAX_ACTIVE_AUDIO_VOICES) return false;
  activeAudioVoices++;
  node.onended = () => { activeAudioVoices = Math.max(0, activeAudioVoices - 1); };
  return true;
}

function flushPendingSfx() {
  if (!audioCtx || audioCtx.state !== 'running') return;
  const pending = Array.from(pendingSfx.entries());
  pendingSfx.clear();
  for (const [type, p] of pending) playSFX(type, p);
}

function ensureAudio() {
  if (!audioCtx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return Promise.resolve(false);
    audioCtx = new AC();
    audioMasterGain = audioCtx.createGain();
    audioMasterGain.gain.value = 0.65;
    const comp = audioCtx.createDynamicsCompressor();
    comp.threshold.value = -4;
    comp.knee.value = 12;
    comp.ratio.value = 2.5;
    comp.attack.value = 0.005;
    comp.release.value = 0.06;
    audioMasterGain.connect(comp);
    comp.connect(audioCtx.destination);
    const len = Math.floor(audioCtx.sampleRate * 0.5);
    sharedNoiseBuf = audioCtx.createBuffer(1, len, audioCtx.sampleRate);
    const data = sharedNoiseBuf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
  }
  if (audioCtx.state !== 'running' && !isAudioResuming) {
    isAudioResuming = true;
    audioResumePromise = audioCtx.resume().then(() => {
      isAudioResuming = false;
      if (audioCtx.state !== 'running') return false;
      flushPendingSfx();
      if (musicTrackIdx > 0) startBGM(musicTrackIdx);
      return true;
    }).catch(error => {
      isAudioResuming = false;
      pendingSfx.clear();
      console.warn('AudioContext resume failed:', error);
      return false;
    });
  }
  return audioCtx.state === 'running' ? Promise.resolve(true) : (audioResumePromise || Promise.resolve(false));
}

function playSFX(type, p = 1) {
  if (!soundOn) return;
  if (!audioCtx || !audioMasterGain) ensureAudio();
  if (!audioCtx || !audioMasterGain) return;
  if (audioCtx.state !== 'running') {
    pendingSfx.set(type, p);
    ensureAudio();
    return;
  }

  const nowMs = performance.now();
  const gapMap = {
    chainsaw: 80, flame: 70, dragonIce: 70,
    hit: 35, slashCrit: 55, shatter: 65, repulsor: 55,
    gun: 45, stun: 65, slap: 50, explode: 75, spit: 60, slipper: 60,
    armor: 55, armorBreak: 80, block: 55, parry: 70, lightning: 70,
    divine: 90, divineHit: 55, blood: 65, roar: 120, boing: 65, portal: 70,
  };
  const minGap = gapMap[type] || 0;
  if (minGap > 0 && nowMs - (sfxLastTime[type] || 0) < minGap) return;
  sfxLastTime[type] = nowMs;

  const now = audioCtx.currentTime;

  const noise = (dur, vol, freq, ft = 'bandpass', q = 1) => {
    if (!sharedNoiseBuf) return;
    const s = audioCtx.createBufferSource(); s.buffer = sharedNoiseBuf;
    if (!reserveAudioVoice(s)) return;
    if (dur > sharedNoiseBuf.duration) s.loop = true;
    const maxStart = Math.max(0, sharedNoiseBuf.duration - dur - 0.02);
    const f = audioCtx.createBiquadFilter(); f.type = ft; f.frequency.value = freq; f.Q.value = q;
    const g = audioCtx.createGain(); g.gain.setValueAtTime(vol, now); g.gain.exponentialRampToValueAtTime(0.001, now + dur);
    s.connect(f).connect(g).connect(audioMasterGain);
    s.start(now, Math.random() * maxStart, dur + 0.02);
  };

  const beep = (t, f1, f2, dur, vol, delay = 0) => {
    const o = audioCtx.createOscillator(), g = audioCtx.createGain();
    if (!reserveAudioVoice(o)) return;
    o.type = t; o.frequency.setValueAtTime(f1, now + delay);
    o.frequency.exponentialRampToValueAtTime(Math.max(1, f2), now + delay + dur);
    g.gain.setValueAtTime(vol, now + delay); g.gain.exponentialRampToValueAtTime(0.001, now + delay + dur);
    o.connect(g).connect(audioMasterGain);
    o.start(now + delay); o.stop(now + delay + dur + 0.02);
  };

  // Thêm hàm tạo Sub-Bass cực trầm cho các đòn đánh nặng / nổ
  const subBass = (f1, f2, dur, vol, delay = 0) => {
    const o = audioCtx.createOscillator(), g = audioCtx.createGain();
    if (!reserveAudioVoice(o)) return;
    o.type = 'sine'; o.frequency.setValueAtTime(f1, now + delay);
    o.frequency.exponentialRampToValueAtTime(Math.max(10, f2), now + delay + dur);
    g.gain.setValueAtTime(vol, now + delay); g.gain.exponentialRampToValueAtTime(0.001, now + delay + dur);
    o.connect(g).connect(audioMasterGain);
    o.start(now + delay); o.stop(now + delay + dur + 0.03);
  };

  if (type === 'hit') {
    subBass(120, 25, 0.15, Math.min(0.35, 0.15 * p));
    beep('triangle', 180 * Math.min(1.5, 0.9 + p * 0.2), 30, 0.10, Math.min(0.28, 0.12 * p));
    noise(0.08, 0.22, 1200, 'lowpass');
  } else if (type === 'portal') {
    beep('sine', 220, 880, 0.25, 0.2); beep('sawtooth', 540, 160, 0.3, 0.14, 0.05);
  } else if (type === 'excalibur') {
    subBass(80, 20, 0.7, 0.3); noise(0.6, 0.4, 2400, 'highpass'); beep('sawtooth', 600, 80, 0.7, 0.28); beep('sine', 1200, 220, 0.6, 0.18, 0.05);
  } else if (type === 'ironMaiden') {
    subBass(100, 30, 0.35, 0.3); noise(0.25, 0.35, 600, 'lowpass'); beep('square', 160, 45, 0.32, 0.22);
  } else if (type === 'divineHit') {
    subBass(150, 30, 0.2, 0.25); beep('sine', 1400, 380, 0.24, 0.22); noise(0.16, 0.25, 3800, 'highpass');
  } else if (type === 'voidFall') {
    subBass(180, 20, 0.8, 0.35); beep('sawtooth', 280, 22, 0.85, 0.28);
  } else if (type === 'chainsaw') {
    beep('sawtooth', 110 + rand(-10, 15), 65, 0.09, 0.1); noise(0.08, 0.08, 1400, 'bandpass');
  } else if (type === 'stun') {
    noise(0.2, 0.22, 3800, 'bandpass', 4); beep('square', 720, 120, 0.18, 0.12);
  } else if (type === 'shatter') {
    noise(0.3, 0.35, 4200, 'highpass'); beep('triangle', 1600, 520, 0.22, 0.2); beep('sine', 2400, 880, 0.15, 0.14, 0.04);
  } else if (type === 'blood') {
    subBass(90, 35, 0.3, 0.25); beep('sawtooth', 140, 35, 0.32, 0.2); noise(0.22, 0.2, 450, 'lowpass');
  } else if (type === 'eat') {
    subBass(120, 40, 0.1, 0.2); beep('triangle', 200, 80, 0.1, 0.14); noise(0.08, 0.12, 1100, 'bandpass');
  } else if (type === 'jetpackBlow') {
    subBass(70, 20, 0.5, 0.35); noise(0.5, 0.4, 280, 'lowpass'); beep('sawtooth', 340, 30, 0.48, 0.22);
  } else if (type === 'slap') {
    noise(0.1, 0.32, 2600, 'highpass'); beep('triangle', 320, 120, 0.08, 0.15);
  } else if (type === 'slipper') {
    noise(0.09, 0.38, 1800, 'bandpass'); beep('sine', 240, 90, 0.08, 0.18);
  } else if (type === 'pan') {
    subBass(200, 60, 0.4, 0.28); beep('sine', 420, 310, 0.5, 0.3); beep('triangle', 820, 580, 0.3, 0.16); noise(0.06, 0.12, 2200, 'bandpass');
  } else if (type === 'boing') {
    beep('sine', 160, 520, 0.18, 0.22);
  } else if (type === 'horn') {
    beep('sawtooth', 440, 435, 0.16, 0.22, 0); beep('sawtooth', 440, 435, 0.26, 0.25, 0.2);
  } else if (type === 'isekaiChime') {
    [523, 659, 784, 1046, 1318, 1568].forEach((fr, i) => beep('sine', fr, fr * 1.01, 0.4, 0.12, i * 0.1));
  } else if (type === 'music') {
    [523, 659, 784, 1046].forEach((fr, i) => beep('sine', fr, fr * 1.01, 0.22, 0.1, i * 0.08));
  } else if (type === 'armor') {
    beep('triangle', 480, 160, 0.09, 0.14);
  } else if (type === 'armorBreak') {
    subBass(110, 30, 0.25, 0.25); noise(0.2, 0.3, 1600); beep('sawtooth', 320, 55, 0.26, 0.18);
  } else if (type === 'repulsor') {
    beep('sawtooth', 1100, 200, 0.18, 0.14); subBass(150, 40, 0.15, 0.2);
  } else if (type === 'snap') {
    beep('square', 720, 280, 0.09, 0.12);
  } else if (type === 'block' || type === 'parry') {
    beep('square', type === 'parry' ? 1100 : 580, type === 'parry' ? 320 : 180, 0.14, type === 'parry' ? 0.16 : 0.08);
  } else if (type === 'gun' || type === 'shotgun') {
    subBass(140, 30, type === 'shotgun' ? 0.28 : 0.12, type === 'shotgun' ? 0.35 : 0.2);
    noise(type === 'shotgun' ? 0.25 : 0.12, type === 'shotgun' ? 0.35 : 0.18, type === 'shotgun' ? 700 : 2000, 'lowpass');
  } else if (type === 'flame') {
    noise(0.14, 0.14, 550, 'bandpass');
  } else if (type === 'explode' || type === 'nuke') {
    const isN = type === 'nuke';
    subBass(isN ? 80 : 110, isN ? 12 : 22, isN ? 1.2 : 0.5, isN ? 0.45 : 0.35);
    noise(isN ? 1.1 : 0.48, isN ? 0.45 : 0.32, 220, 'lowpass');
    beep('sawtooth', isN ? 70 : 90, 15, isN ? 0.8 : 0.45, 0.25);
  } else if (type === 'laser' || type === 'clash') {
    beep('sawtooth', type === 'clash' ? 840 : 520, 100, type === 'clash' ? 0.28 : 0.34, 0.15);
  } else if (type === 'lightning') {
    subBass(100, 20, 0.3, 0.3); noise(0.3, 0.28, 4800, 'highpass');
  } else if (type === 'divine') {
    subBass(90, 40, 0.4, 0.3); noise(0.35, 0.28, 4200, 'highpass'); beep('sawtooth', 180, 960, 0.4, 0.12); beep('sine', 120, 40, 0.45, 0.2);
  } else if (type === 'spit') {
    noise(0.08, 0.15, 3600, 'highpass');
  } else if (type === 'timestop') {
    subBass(200, 30, 0.7, 0.35); beep('sine', 580, 45, 0.65, 0.26);
  } else if (type === 'darkOrb') {
    subBass(120, 25, 0.55, 0.32); beep('sine', 160, 38, 0.52, 0.28); noise(0.28, 0.2, 380, 'lowpass');
  } else if (type === 'howl') {
    beep('sawtooth', 240, 580, 0.4, 0.2, 0); beep('sawtooth', 580, 280, 0.6, 0.2, 0.38);
  } else if (type === 'whistle') {
    beep('sine', 1800, 2300, 0.2, 0.16, 0); beep('sine', 2300, 1900, 0.28, 0.16, 0.2);
  } else if (type === 'roar') {
    subBass(110, 30, 0.8, 0.38); beep('sawtooth', 140, 45, 0.78, 0.28); noise(0.6, 0.3, 380, 'lowpass');
  } else if (type === 'web') {
    noise(0.1, 0.2, 3200, 'highpass'); beep('triangle', 820, 280, 0.09, 0.1);
  } else if (type === 'slashCrit') {
    subBass(130, 40, 0.18, 0.22); noise(0.14, 0.28, 3800, 'highpass'); beep('sawtooth', 1250, 220, 0.16, 0.2);
  } else if (type === 'dragonIce') {
    noise(0.18, 0.15, 4200, 'highpass'); beep('sine', 950, 400, 0.15, 0.1);
  } else if (type === 'anime' || type === 'demon') {
    const notes = type === 'demon' ? [110, 140, 180, 240] : [261, 329, 392, 523, 659];
    notes.forEach((freq, idx) => {
      const o = audioCtx.createOscillator(), gn = audioCtx.createGain(), t0 = now + idx * 0.06;
      if (!reserveAudioVoice(o)) return;
      o.type = type === 'demon' ? 'sawtooth' : 'triangle';
      o.frequency.setValueAtTime(freq * 0.65, t0); o.frequency.exponentialRampToValueAtTime(freq * 1.55, t0 + 0.9);
      gn.gain.setValueAtTime(0.001, t0); gn.gain.linearRampToValueAtTime(type === 'demon' ? 0.075 : 0.095, t0 + 0.08);
      gn.gain.exponentialRampToValueAtTime(0.001, t0 + 1.1);
      o.connect(gn).connect(audioMasterGain); o.start(t0); o.stop(t0 + 1.15);
    });
  } else if (type === 'ko') {
    subBass(150, 20, 0.65, 0.35); beep('sawtooth', 190, 24, 0.6, 0.24);
  }
}

// ==========================================================
// MULTI-TRACK PROCEDURAL SYNTH BGM ENGINE (4 Thể Loại Nhạc)
// ==========================================================
let musicTrackIdx = 0; // 0: Tắt, 1: Cyber Synth, 2: Boss Vực Thẳm, 3: Thánh Ca Epic, 4: Retro 8-bit
const musicTrackNames = ['Tắt', 'Cyber Synth', 'Boss Vực Thẳm', 'Thánh Ca Epic', 'Retro 8-bit'];
let bgmTimer = null;
let bgmStep = 0;

function cycleMusicTrack() {
  musicTrackIdx = (musicTrackIdx + 1) % musicTrackNames.length;
  const el = $('bgmLabel');
  if (el) el.textContent = musicTrackNames[musicTrackIdx];
  updateToggleBtn('btnMusic', musicTrackIdx > 0, musicTrackNames[musicTrackIdx], 'Tắt');
  
  stopBGM();
  if (musicTrackIdx > 0) {
    ensureAudio();
    startBGM(musicTrackIdx);
  }
}

function startBGM(trackId) {
  if (bgmTimer) clearInterval(bgmTimer);
  bgmStep = 0;
  
  // Tốc độ nhịp điệu (Tempo) khác nhau cho từng bài
  let tempo = 210; // Mặc định Cyber
  if (trackId === 2) tempo = 280; // Boss (chậm, nặng nề)
  if (trackId === 3) tempo = 175; // Epic (nhanh, dồn dập)
  if (trackId === 4) tempo = 150; // Retro 8-bit (rất nhanh)

  bgmTimer = setInterval(() => {
    if (musicTrackIdx === 0 || !audioCtx || audioCtx.state !== 'running') return;

    if (trackId === 1) { // --- TRACK 1: CYBER SYNTH ---
      const bass = [110, 110, 130.81, 146.83, 164.81, 146.83, 130.81, 123.47];
      playSynthNote(bass[bgmStep % bass.length], 'sawtooth', 0.14, 700, 200, 0.2);
      if (bgmStep % 2 === 0) {
        const lead = [440, 523.25, 587.33, 659.25, 783.99];
        playSynthNote(lead[(bgmStep / 2) % lead.length], 'triangle', 0.065, 1200, 400, 0.16);
      }
    } else if (trackId === 2) { // --- TRACK 2: BOSS VỰC THẲM (Dark & Heavy) ---
      const bass = [65.41, 65.41, 58.27, 55.0, 49.0, 55.0];
      playSynthNote(bass[bgmStep % bass.length], 'sawtooth', 0.22, 350, 70, 0.32);
      if (bgmStep % 4 === 0) {
        playSynthNote(196.0, 'square', 0.09, 900, 200, 0.18);
      }
    } else if (trackId === 3) { // --- TRACK 3: THÁNH CA EPIC (Triumphant) ---
      const scale = [261.63, 293.66, 329.63, 392.00, 440.00, 523.25, 587.33];
      const f = scale[Math.floor(Math.sin(bgmStep * 0.4) * 3 + 3)];
      playSynthNote(f, 'square', 0.1, 1100, 450, 0.18);
      if (bgmStep % 2 === 0) {
        playSynthNote(f * 0.5, 'sawtooth', 0.16, 500, 150, 0.2);
      }
    } else if (trackId === 4) { // --- TRACK 4: RETRO 8-BIT (Chiptune) ---
      const chiptune = [330, 392, 440, 523.25, 587.33, 523.25, 440, 392, 330, 261.63];
      playSynthNote(chiptune[bgmStep % chiptune.length], 'square', 0.07, 2200, 1100, 0.1);
      if (bgmStep % 4 === 0) {
        playSynthNote(98.0, 'triangle', 0.12, 300, 80, 0.12); // Trống bass 8-bit
      }
    }

    bgmStep++;
  }, tempo);
}

function stopBGM() {
  if (bgmTimer) {
    clearInterval(bgmTimer);
    bgmTimer = null;
  }
}

function playSynthNote(freq, type, vol, filterStart, filterEnd, dur) {
  if (!audioCtx || audioCtx.state !== 'running' || !audioMasterGain) return;
  const now = audioCtx.currentTime;
  const o = audioCtx.createOscillator(), g = audioCtx.createGain(), ftr = audioCtx.createBiquadFilter();
  if (!reserveAudioVoice(o)) return;
  o.type = type; o.frequency.setValueAtTime(freq, now);
  ftr.type = 'lowpass'; ftr.frequency.setValueAtTime(filterStart, now); ftr.frequency.exponentialRampToValueAtTime(filterEnd, now + dur);
  g.gain.setValueAtTime(vol, now); g.gain.exponentialRampToValueAtTime(0.001, now + dur + 0.02);
  o.connect(ftr).connect(g).connect(audioMasterGain);
  o.start(now); o.stop(now + dur + 0.04);
}
