// ===== 波次管理 =====

import { WaveState, Enemy, EnemyType, Vec2 } from '../types';
import { WAVE_CONFIGS, ENEMY_TYPES, CANVAS_WIDTH, CANVAS_HEIGHT, ENEMY_SPAWN_MARGIN, TOTAL_WAVES } from '../constants';

let nextEnemyId = 0;

export function createWaveState(waveIndex: number, now: number): WaveState {
  const config = WAVE_CONFIGS[Math.min(waveIndex, WAVE_CONFIGS.length - 1)];
  return {
    currentWave: waveIndex,
    enemiesSpawned: 0,
    enemiesRequired: config.enemies,
    waveStartTime: now,
    nextSpawnTime: now + 1000, // 1秒后开始生成
    waveCleared: false,
  };
}

export function shouldSpawnEnemy(wave: WaveState, now: number): boolean {
  if (wave.enemiesSpawned >= wave.enemiesRequired) return false;
  return now >= wave.nextSpawnTime;
}

export function spawnEnemy(wave: WaveState, playerPos: Vec2, now: number): Enemy {
  const config = WAVE_CONFIGS[Math.min(wave.currentWave, WAVE_CONFIGS.length - 1)];
  const types = config.types as readonly string[];
  const typeName = types[Math.floor(Math.random() * types.length)] as EnemyType;
  const typeData = ENEMY_TYPES[typeName];

  // 从屏幕边缘随机生成
  const side = Math.floor(Math.random() * 4);
  let x: number, y: number;
  switch (side) {
    case 0: // 上
      x = Math.random() * CANVAS_WIDTH;
      y = -ENEMY_SPAWN_MARGIN;
      break;
    case 1: // 右
      x = CANVAS_WIDTH + ENEMY_SPAWN_MARGIN;
      y = Math.random() * CANVAS_HEIGHT;
      break;
    case 2: // 下
      x = Math.random() * CANVAS_WIDTH;
      y = CANVAS_HEIGHT + ENEMY_SPAWN_MARGIN;
      break;
    default: // 左
      x = -ENEMY_SPAWN_MARGIN;
      y = Math.random() * CANVAS_HEIGHT;
      break;
  }

  // 增加波次难度：后续波次敌人属性提升
  const waveMultiplier = 1 + wave.currentWave * 0.15;

  wave.enemiesSpawned++;
  wave.nextSpawnTime = now + config.spawnInterval;

  return {
    id: nextEnemyId++,
    type: typeName,
    pos: { x, y },
    hp: Math.round(typeData.hp * waveMultiplier),
    maxHp: Math.round(typeData.hp * waveMultiplier),
    speed: typeData.speed,
    size: typeData.size,
    damage: Math.round(typeData.damage * waveMultiplier),
    color: typeData.color,
    xp: typeData.xp,
    hitFlashUntil: 0,
  };
}

export function isWaveCleared(wave: WaveState, aliveEnemies: number): boolean {
  return wave.enemiesSpawned >= wave.enemiesRequired && aliveEnemies === 0;
}

export function isFinalWave(wave: WaveState): boolean {
  return wave.currentWave >= TOTAL_WAVES - 1;
}

export function resetEnemyIdCounter() {
  nextEnemyId = 0;
}
