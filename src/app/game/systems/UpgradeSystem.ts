// ===== 升级系统 =====

import { Upgrade, PlayerStats } from '../types';

const ALL_UPGRADES: Upgrade[] = [
  {
    id: 'hp_up',
    name: '生命强化',
    description: '最大生命值 +25',
    icon: '❤️',
    apply: (s: PlayerStats) => { s.maxHp += 25; },
  },
  {
    id: 'damage_up',
    name: '攻击强化',
    description: '伤害 +8',
    icon: '⚔️',
    apply: (s: PlayerStats) => { s.damage += 8; },
  },
  {
    id: 'speed_up',
    name: '疾风之靴',
    description: '移动速度 +0.5',
    icon: '👟',
    apply: (s: PlayerStats) => { s.speed += 0.5; },
  },
  {
    id: 'fire_rate_up',
    name: '急速射击',
    description: '射速提升 15%',
    icon: '🔥',
    apply: (s: PlayerStats) => { s.fireRate = Math.max(100, s.fireRate * 0.85); },
  },
  {
    id: 'bullet_count_up',
    name: '散射弹幕',
    description: '同时发射子弹 +1',
    icon: '💥',
    apply: (s: PlayerStats) => { s.bulletCount += 1; },
  },
  {
    id: 'armor_up',
    name: '铁壁防御',
    description: '护甲 +5，减少受到的伤害',
    icon: '🛡️',
    apply: (s: PlayerStats) => { s.armor += 5; },
  },
  {
    id: 'bullet_speed_up',
    name: '高速弹头',
    description: '子弹速度 +2',
    icon: '💨',
    apply: (s: PlayerStats) => { s.bulletSpeed += 2; },
  },
  {
    id: 'pickup_range_up',
    name: '磁力拾取',
    description: '拾取范围 +30',
    icon: '🧲',
    apply: (s: PlayerStats) => { s.pickupRange += 30; },
  },
  {
    id: 'full_heal',
    name: '圣光治愈',
    description: '恢复全部生命值',
    icon: '✨',
    apply: (s: PlayerStats) => { s.maxHp = s.maxHp; /* hp 在外部设为 maxHp */ },
  },
];

export function getRandomUpgrades(count: number = 3): Upgrade[] {
  const shuffled = [...ALL_UPGRADES].sort(() => Math.random() - 0.5);
  return shuffled.slice(0, count);
}

export function isFullHeal(upgrade: Upgrade): boolean {
  return upgrade.id === 'full_heal';
}
