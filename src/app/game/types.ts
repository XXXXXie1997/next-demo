// ===== 游戏类型定义 =====

export type GameState = 'menu' | 'playing' | 'upgrading' | 'gameover' | 'victory';

export type EnemyType = 'basic' | 'fast' | 'tank';

export interface Vec2 {
  x: number;
  y: number;
}

export interface PlayerStats {
  maxHp: number;
  speed: number;
  damage: number;
  fireRate: number;     // 射击间隔（ms）
  bulletSpeed: number;
  bulletCount: number;  // 同时发射子弹数
  armor: number;        // 减伤
  pickupRange: number;  // 拾取范围
}

export interface Player {
  pos: Vec2;
  hp: number;
  stats: PlayerStats;
  lastFireTime: number;
  invincibleUntil: number;
  xp: number;
  level: number;
  kills: number;
}

export interface Enemy {
  id: number;
  type: EnemyType;
  pos: Vec2;
  hp: number;
  maxHp: number;
  speed: number;
  size: number;
  damage: number;
  color: string;
  xp: number;
  hitFlashUntil: number;
}

export interface Projectile {
  id: number;
  pos: Vec2;
  vel: Vec2;
  damage: number;
  size: number;
  createdAt: number;
}

export interface XpOrb {
  id: number;
  pos: Vec2;
  value: number;
  createdAt: number;
}

export interface DamageNumber {
  id: number;
  pos: Vec2;
  value: number;
  createdAt: number;
  color: string;
}

export interface Particle {
  id: number;
  pos: Vec2;
  vel: Vec2;
  color: string;
  size: number;
  life: number;
  maxLife: number;
}

export interface Upgrade {
  id: string;
  name: string;
  description: string;
  icon: string; // emoji 或标识
  apply: (stats: PlayerStats) => void;
}

export interface WaveState {
  currentWave: number;
  enemiesSpawned: number;
  enemiesRequired: number;
  waveStartTime: number;
  nextSpawnTime: number;
  waveCleared: boolean;
}

export interface InputState {
  keys: Set<string>;
  mousePos: Vec2;
}
