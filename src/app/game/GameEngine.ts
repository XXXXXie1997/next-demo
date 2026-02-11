// ===== 游戏引擎 - 核心逻辑与状态管理 =====

import {
  GameState, Player, Enemy, Projectile, XpOrb,
  DamageNumber, Particle, Upgrade, Vec2, WaveState,
} from './types';
import {
  CANVAS_WIDTH, CANVAS_HEIGHT, PLAYER_SIZE,
  PLAYER_SPEED, PLAYER_MAX_HP, PLAYER_FIRE_RATE,
  PLAYER_DAMAGE, PLAYER_BULLET_SPEED, BULLET_SIZE,
  BULLET_LIFETIME, XP_PER_LEVEL,
} from './constants';
import {
  createWaveState, shouldSpawnEnemy, spawnEnemy,
  isWaveCleared, isFinalWave, resetEnemyIdCounter,
} from './systems/WaveManager';
import { getRandomUpgrades, isFullHeal } from './systems/UpgradeSystem';
import { InputManager } from './systems/InputManager';

let nextId = 1000;
function uid() { return nextId++; }

// 升级卡片布局常量（引擎点击检测与渲染器共用）
export const UPGRADE_CARD_WIDTH = 180;
export const UPGRADE_CARD_HEIGHT = 240;
export const UPGRADE_CARD_GAP = 24;

export class GameEngine {
  gameState: GameState = 'menu';
  player!: Player;
  enemies: Enemy[] = [];
  projectiles: Projectile[] = [];
  xpOrbs: XpOrb[] = [];
  damageNumbers: DamageNumber[] = [];
  particles: Particle[] = [];
  waveState!: WaveState;
  upgradeOptions: Upgrade[] = [];
  input: InputManager;
  lastTime = 0;

  // 特效
  shakeAmount = 0;
  waveAnnounceUntil = 0;

  constructor(canvas: HTMLCanvasElement) {
    this.input = new InputManager(canvas);
  }

  startGame() {
    this.gameState = 'playing';
    resetEnemyIdCounter();
    nextId = 1000;
    const now = performance.now();

    this.player = {
      pos: { x: CANVAS_WIDTH / 2, y: CANVAS_HEIGHT / 2 },
      hp: PLAYER_MAX_HP,
      stats: {
        maxHp: PLAYER_MAX_HP,
        speed: PLAYER_SPEED,
        damage: PLAYER_DAMAGE,
        fireRate: PLAYER_FIRE_RATE,
        bulletSpeed: PLAYER_BULLET_SPEED,
        bulletCount: 1,
        armor: 0,
        pickupRange: 60,
      },
      lastFireTime: 0,
      invincibleUntil: 0,
      xp: 0,
      level: 1,
      kills: 0,
    };

    this.enemies = [];
    this.projectiles = [];
    this.xpOrbs = [];
    this.damageNumbers = [];
    this.particles = [];
    this.waveState = createWaveState(0, now);
    this.upgradeOptions = [];
    this.lastTime = now;
    this.shakeAmount = 0;
    this.waveAnnounceUntil = now + 2500;
  }

  update(now: number) {
    if (this.gameState !== 'playing') return;

    this.lastTime = now;

    this.updatePlayer();
    this.updateShooting(now);
    this.updateProjectiles(now);
    this.updateEnemies(now);
    this.updateXpOrbs(now);
    this.checkCollisions(now);
    this.updateParticles();
    this.updateDamageNumbers(now);
    this.updateWave(now);

    // 屏幕震动衰减
    this.shakeAmount *= 0.88;
    if (this.shakeAmount < 0.5) this.shakeAmount = 0;
  }

  // ---------- 玩家移动 ----------
  private updatePlayer() {
    const movement = this.input.getMovement();
    const p = this.player;
    p.pos.x += movement.x * p.stats.speed;
    p.pos.y += movement.y * p.stats.speed;

    const margin = PLAYER_SIZE * 0.6;
    p.pos.x = Math.max(margin, Math.min(CANVAS_WIDTH - margin, p.pos.x));
    p.pos.y = Math.max(margin, Math.min(CANVAS_HEIGHT - margin, p.pos.y));
  }

  // ---------- 自动射击 ----------
  private updateShooting(now: number) {
    if (now - this.player.lastFireTime < this.player.stats.fireRate) return;
    if (this.enemies.length === 0) return;

    // 瞄准最近敌人
    let nearest = this.enemies[0];
    let nearestDist = Infinity;
    for (const e of this.enemies) {
      const d = this.dist(this.player.pos, e.pos);
      if (d < nearestDist) {
        nearestDist = d;
        nearest = e;
      }
    }

    const angle = Math.atan2(
      nearest.pos.y - this.player.pos.y,
      nearest.pos.x - this.player.pos.x
    );

    const count = this.player.stats.bulletCount;
    const spread = count > 1 ? Math.PI / 6 : 0;

    for (let i = 0; i < count; i++) {
      const a = count > 1
        ? angle - spread / 2 + (spread / (count - 1)) * i
        : angle;

      this.projectiles.push({
        id: uid(),
        pos: { x: this.player.pos.x, y: this.player.pos.y },
        vel: {
          x: Math.cos(a) * this.player.stats.bulletSpeed,
          y: Math.sin(a) * this.player.stats.bulletSpeed,
        },
        damage: this.player.stats.damage,
        size: BULLET_SIZE,
        createdAt: now,
      });
    }

    this.player.lastFireTime = now;
  }

  // ---------- 子弹更新 ----------
  private updateProjectiles(now: number) {
    this.projectiles = this.projectiles.filter(p => {
      p.pos.x += p.vel.x;
      p.pos.y += p.vel.y;
      if (now - p.createdAt > BULLET_LIFETIME) return false;
      return p.pos.x > -30 && p.pos.x < CANVAS_WIDTH + 30 &&
             p.pos.y > -30 && p.pos.y < CANVAS_HEIGHT + 30;
    });
  }

  // ---------- 敌人更新 ----------
  private updateEnemies(now: number) {
    if (shouldSpawnEnemy(this.waveState, now)) {
      this.enemies.push(spawnEnemy(this.waveState, this.player.pos, now));
    }

    for (const e of this.enemies) {
      const dx = this.player.pos.x - e.pos.x;
      const dy = this.player.pos.y - e.pos.y;
      const len = Math.sqrt(dx * dx + dy * dy);
      if (len > 1) {
        e.pos.x += (dx / len) * e.speed;
        e.pos.y += (dy / len) * e.speed;
      }
    }
  }

  // ---------- 经验球拾取 ----------
  private updateXpOrbs(now: number) {
    const range = this.player.stats.pickupRange;
    this.xpOrbs = this.xpOrbs.filter(orb => {
      const d = this.dist(this.player.pos, orb.pos);

      // 在拾取范围内时磁力吸引
      if (d < range) {
        const dx = this.player.pos.x - orb.pos.x;
        const dy = this.player.pos.y - orb.pos.y;
        const len = Math.sqrt(dx * dx + dy * dy);
        if (len > 0) {
          orb.pos.x += (dx / len) * 5;
          orb.pos.y += (dy / len) * 5;
        }
      }

      // 拾取
      if (d < 14) {
        this.player.xp += orb.value;
        this.checkLevelUp();
        return false;
      }

      // 超时移除
      return now - orb.createdAt < 15000;
    });
  }

  // ---------- 碰撞检测 ----------
  private checkCollisions(now: number) {
    // 子弹 vs 敌人
    for (let pi = this.projectiles.length - 1; pi >= 0; pi--) {
      const proj = this.projectiles[pi];
      for (let ei = this.enemies.length - 1; ei >= 0; ei--) {
        const enemy = this.enemies[ei];
        if (this.dist(proj.pos, enemy.pos) < enemy.size * 0.5 + proj.size) {
          enemy.hp -= proj.damage;
          enemy.hitFlashUntil = now + 100;

          // 伤害数字
          this.damageNumbers.push({
            id: uid(),
            pos: {
              x: enemy.pos.x + (Math.random() - 0.5) * 12,
              y: enemy.pos.y - enemy.size * 0.5 - 4,
            },
            value: proj.damage,
            createdAt: now,
            color: '#ffd700',
          });

          // 命中粒子
          this.spawnParticles(proj.pos, enemy.color, 3);
          this.projectiles.splice(pi, 1);

          if (enemy.hp <= 0) {
            this.killEnemy(ei, now);
          }
          break;
        }
      }
    }

    // 敌人 vs 玩家
    if (now > this.player.invincibleUntil) {
      for (const enemy of this.enemies) {
        if (this.dist(this.player.pos, enemy.pos) < PLAYER_SIZE * 0.5 + enemy.size * 0.4) {
          const dmg = Math.max(1, enemy.damage - this.player.stats.armor);
          this.player.hp -= dmg;
          this.player.invincibleUntil = now + 600;
          this.shakeAmount = 10;

          this.damageNumbers.push({
            id: uid(),
            pos: { x: this.player.pos.x, y: this.player.pos.y - PLAYER_SIZE },
            value: dmg,
            createdAt: now,
            color: '#ff4444',
          });

          this.spawnParticles(this.player.pos, '#ff4444', 6);

          if (this.player.hp <= 0) {
            this.player.hp = 0;
            this.gameState = 'gameover';
            this.spawnParticles(this.player.pos, '#f0c040', 25);
          }
          break;
        }
      }
    }
  }

  // ---------- 击杀敌人 ----------
  private killEnemy(index: number, now: number) {
    const enemy = this.enemies[index];
    this.player.kills++;

    // 掉落经验球
    this.xpOrbs.push({
      id: uid(),
      pos: { x: enemy.pos.x, y: enemy.pos.y },
      value: enemy.xp,
      createdAt: now,
    });

    // 死亡粒子爆发
    this.spawnParticles(enemy.pos, enemy.color, 10);
    this.enemies.splice(index, 1);
  }

  // ---------- 升级检查 ----------
  private checkLevelUp() {
    const required = this.player.level * XP_PER_LEVEL;
    if (this.player.xp >= required) {
      this.player.xp -= required;
      this.player.level++;
      this.upgradeOptions = getRandomUpgrades(3);
      this.gameState = 'upgrading';
    }
  }

  // ---------- 选择升级 ----------
  selectUpgrade(index: number) {
    const upgrade = this.upgradeOptions[index];
    if (!upgrade) return;

    upgrade.apply(this.player.stats);

    if (isFullHeal(upgrade)) {
      this.player.hp = this.player.stats.maxHp;
    }

    // 每次升级回复少量生命
    this.player.hp = Math.min(this.player.hp + 10, this.player.stats.maxHp);

    this.upgradeOptions = [];
    this.gameState = 'playing';
    this.lastTime = performance.now();
  }

  // ---------- 波次推进 ----------
  private updateWave(now: number) {
    if (isWaveCleared(this.waveState, this.enemies.length)) {
      if (isFinalWave(this.waveState)) {
        this.gameState = 'victory';
        return;
      }
      this.waveState = createWaveState(this.waveState.currentWave + 1, now);
      this.waveAnnounceUntil = now + 2500;
    }
  }

  // ---------- 粒子效果 ----------
  private spawnParticles(pos: Vec2, color: string, count: number) {
    for (let i = 0; i < count; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = 1 + Math.random() * 3.5;
      this.particles.push({
        id: uid(),
        pos: { x: pos.x, y: pos.y },
        vel: { x: Math.cos(angle) * speed, y: Math.sin(angle) * speed },
        color,
        size: 2 + Math.random() * 3,
        life: 1,
        maxLife: 1,
      });
    }
  }

  private updateParticles() {
    this.particles = this.particles.filter(p => {
      p.pos.x += p.vel.x;
      p.pos.y += p.vel.y;
      p.vel.x *= 0.97;
      p.vel.y *= 0.97;
      p.life -= 0.025;
      p.size *= 0.96;
      return p.life > 0;
    });
  }

  // ---------- 伤害数字 ----------
  private updateDamageNumbers(now: number) {
    this.damageNumbers = this.damageNumbers.filter(d => {
      d.pos.y -= 0.8;
      return now - d.createdAt < 800;
    });
  }

  // ---------- 升级卡片碰撞区域 ----------
  getUpgradeCardBounds() {
    const count = this.upgradeOptions.length;
    const totalW = count * UPGRADE_CARD_WIDTH + (count - 1) * UPGRADE_CARD_GAP;
    const startX = (CANVAS_WIDTH - totalW) / 2;
    const startY = (CANVAS_HEIGHT - UPGRADE_CARD_HEIGHT) / 2 + 20;

    return this.upgradeOptions.map((_, i) => ({
      x: startX + i * (UPGRADE_CARD_WIDTH + UPGRADE_CARD_GAP),
      y: startY,
      w: UPGRADE_CARD_WIDTH,
      h: UPGRADE_CARD_HEIGHT,
    }));
  }

  // ---------- 点击处理 ----------
  handleClick(x: number, y: number) {
    if (this.gameState === 'menu') {
      this.startGame();
      return;
    }

    if (this.gameState === 'upgrading') {
      const bounds = this.getUpgradeCardBounds();
      for (let i = 0; i < bounds.length; i++) {
        const b = bounds[i];
        if (x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h) {
          this.selectUpgrade(i);
          return;
        }
      }
      return;
    }

    if (this.gameState === 'gameover' || this.gameState === 'victory') {
      this.startGame();
    }
  }

  // ---------- 工具方法 ----------
  private dist(a: Vec2, b: Vec2): number {
    const dx = a.x - b.x;
    const dy = a.y - b.y;
    return Math.sqrt(dx * dx + dy * dy);
  }

  destroy() {
    this.input.destroy();
  }
}
