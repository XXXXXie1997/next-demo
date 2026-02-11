// ===== 游戏常量 =====

export const CANVAS_WIDTH = 960;
export const CANVAS_HEIGHT = 640;
export const PIXEL_SCALE = 2; // 像素放大倍数

// 玩家
export const PLAYER_SIZE = 16;
export const PLAYER_SPEED = 2.5;
export const PLAYER_MAX_HP = 100;
export const PLAYER_FIRE_RATE = 500; // 毫秒
export const PLAYER_DAMAGE = 20;
export const PLAYER_BULLET_SPEED = 6;

// 敌人
export const ENEMY_SPAWN_MARGIN = 40; // 从屏幕边缘生成
export const ENEMY_TYPES = {
  basic: {
    size: 12,
    speed: 1.2,
    hp: 40,
    damage: 10,
    color: '#e74c3c',
    xp: 10,
  },
  fast: {
    size: 10,
    speed: 2.5,
    hp: 20,
    damage: 8,
    color: '#e67e22',
    xp: 15,
  },
  tank: {
    size: 18,
    speed: 0.7,
    hp: 100,
    damage: 20,
    color: '#8e44ad',
    xp: 25,
  },
} as const;

// 波次
export const TOTAL_WAVES = 5;
export const WAVE_DURATION = 30_000; // 每波 30 秒
export const WAVE_CONFIGS = [
  { enemies: 8,  types: ['basic'],                spawnInterval: 2500 },
  { enemies: 14, types: ['basic', 'fast'],         spawnInterval: 2000 },
  { enemies: 20, types: ['basic', 'fast'],         spawnInterval: 1600 },
  { enemies: 25, types: ['basic', 'fast', 'tank'], spawnInterval: 1300 },
  { enemies: 32, types: ['basic', 'fast', 'tank'], spawnInterval: 1000 },
] as const;

// 经验与升级
export const XP_PER_LEVEL = 50;

// 子弹
export const BULLET_SIZE = 4;
export const BULLET_LIFETIME = 1500; // 毫秒

// 颜色
export const COLORS = {
  bg: '#1a1a2e',
  ground: '#16213e',
  gridLine: '#1b2840',
  playerBody: '#f0c040',
  playerEye: '#2c3e50',
  bullet: '#ffd700',
  xpOrb: '#2ecc71',
  hpBar: '#e74c3c',
  hpBarBg: '#444',
  xpBar: '#3498db',
  xpBarBg: '#444',
  textPrimary: '#ecf0f1',
  textSecondary: '#bdc3c7',
  textAccent: '#f1c40f',
  panelBg: 'rgba(22, 33, 62, 0.92)',
  panelBorder: '#3498db',
  upgradeCard: 'rgba(30, 50, 80, 0.95)',
  upgradeCardHover: 'rgba(52, 152, 219, 0.3)',
};
