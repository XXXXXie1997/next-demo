// ===== 渲染器 - Canvas 绘制系统 =====

import { GameEngine, UPGRADE_CARD_WIDTH, UPGRADE_CARD_HEIGHT, UPGRADE_CARD_GAP } from './GameEngine';
import {
  CANVAS_WIDTH, CANVAS_HEIGHT, PLAYER_SIZE, COLORS,
  XP_PER_LEVEL, TOTAL_WAVES,
} from './constants';

export class Renderer {
  private ctx: CanvasRenderingContext2D;

  constructor(canvas: HTMLCanvasElement) {
    this.ctx = canvas.getContext('2d')!;
  }

  render(engine: GameEngine, now: number) {
    const ctx = this.ctx;
    ctx.clearRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

    ctx.save();

    // 屏幕震动
    if (engine.shakeAmount > 0) {
      ctx.translate(
        (Math.random() - 0.5) * engine.shakeAmount * 2,
        (Math.random() - 0.5) * engine.shakeAmount * 2
      );
    }

    this.drawBackground(ctx);
    this.drawXpOrbs(ctx, engine, now);
    this.drawProjectiles(ctx, engine);
    this.drawEnemies(ctx, engine, now);
    this.drawPlayer(ctx, engine, now);
    this.drawParticles(ctx, engine);
    this.drawDamageNumbers(ctx, engine, now);

    ctx.restore();

    // HUD 不受震动影响
    if (engine.gameState === 'playing') {
      this.drawHUD(ctx, engine);
      this.drawWaveAnnouncement(ctx, engine, now);
    }

    // 覆盖层界面
    switch (engine.gameState) {
      case 'menu': this.drawMenu(ctx, now); break;
      case 'upgrading': this.drawUpgradeScreen(ctx, engine, now); break;
      case 'gameover': this.drawGameOver(ctx, engine); break;
      case 'victory': this.drawVictory(ctx, engine, now); break;
    }
  }

  // ===== 背景 =====
  private drawBackground(ctx: CanvasRenderingContext2D) {
    ctx.fillStyle = COLORS.ground;
    ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

    // 网格线
    ctx.strokeStyle = COLORS.gridLine;
    ctx.lineWidth = 1;
    const gridSize = 40;
    for (let x = 0; x <= CANVAS_WIDTH; x += gridSize) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, CANVAS_HEIGHT);
      ctx.stroke();
    }
    for (let y = 0; y <= CANVAS_HEIGHT; y += gridSize) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(CANVAS_WIDTH, y);
      ctx.stroke();
    }
  }

  // ===== 玩家（可爱土豆角色）=====
  private drawPlayer(ctx: CanvasRenderingContext2D, engine: GameEngine, now: number) {
    const p = engine.player;
    if (!p) return;

    const { x, y } = p.pos;

    // 无敌闪烁
    if (now < p.invincibleUntil && Math.floor(now / 80) % 2 === 0) {
      ctx.globalAlpha = 0.3;
    }

    // 呼吸动画
    const bob = Math.sin(now * 0.004) * 1.8;
    const drawY = y + bob;

    // 阴影
    ctx.fillStyle = 'rgba(0,0,0,0.25)';
    ctx.beginPath();
    ctx.ellipse(x, y + PLAYER_SIZE * 0.75, PLAYER_SIZE * 0.45, PLAYER_SIZE * 0.15, 0, 0, Math.PI * 2);
    ctx.fill();

    // 身体（土豆形状）
    ctx.fillStyle = COLORS.playerBody;
    ctx.beginPath();
    ctx.ellipse(x, drawY, PLAYER_SIZE * 0.55, PLAYER_SIZE * 0.7, 0, 0, Math.PI * 2);
    ctx.fill();

    // 轮廓
    ctx.strokeStyle = '#c8a030';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(x, drawY, PLAYER_SIZE * 0.55, PLAYER_SIZE * 0.7, 0, 0, Math.PI * 2);
    ctx.stroke();

    // 头顶小芽
    ctx.strokeStyle = '#4caf50';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(x, drawY - PLAYER_SIZE * 0.65);
    ctx.quadraticCurveTo(x + 5, drawY - PLAYER_SIZE * 1.0, x + 9, drawY - PLAYER_SIZE * 0.88);
    ctx.stroke();

    // 叶子
    ctx.fillStyle = '#66bb6a';
    ctx.beginPath();
    ctx.ellipse(x + 10, drawY - PLAYER_SIZE * 0.92, 4.5, 2.5, 0.4, 0, Math.PI * 2);
    ctx.fill();

    // 眼睛
    ctx.fillStyle = COLORS.playerEye;
    ctx.beginPath();
    ctx.arc(x - 4, drawY - 3, 3, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(x + 4, drawY - 3, 3, 0, Math.PI * 2);
    ctx.fill();

    // 眼睛高光
    ctx.fillStyle = '#fff';
    ctx.beginPath();
    ctx.arc(x - 3, drawY - 4.5, 1.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(x + 5, drawY - 4.5, 1.3, 0, Math.PI * 2);
    ctx.fill();

    // 腮红
    ctx.fillStyle = 'rgba(255, 140, 90, 0.35)';
    ctx.beginPath();
    ctx.arc(x - 7, drawY + 1, 3, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(x + 7, drawY + 1, 3, 0, Math.PI * 2);
    ctx.fill();

    // 微笑
    ctx.strokeStyle = COLORS.playerEye;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(x, drawY + 2, 3.5, 0.15 * Math.PI, 0.85 * Math.PI);
    ctx.stroke();

    ctx.globalAlpha = 1;
  }

  // ===== 敌人 =====
  private drawEnemies(ctx: CanvasRenderingContext2D, engine: GameEngine, now: number) {
    for (const e of engine.enemies) {
      const { x, y } = e.pos;
      const flashing = now < e.hitFlashUntil;

      // 阴影
      ctx.fillStyle = 'rgba(0,0,0,0.2)';
      ctx.beginPath();
      ctx.ellipse(x, y + e.size * 0.55, e.size * 0.4, e.size * 0.12, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = flashing ? '#fff' : e.color;

      switch (e.type) {
        case 'basic': {
          // 圆形 blob
          ctx.beginPath();
          ctx.arc(x, y, e.size * 0.5, 0, Math.PI * 2);
          ctx.fill();

          if (!flashing) {
            // 白色大眼
            ctx.fillStyle = '#fff';
            ctx.beginPath();
            ctx.arc(x - 3, y - 2, 2.2, 0, Math.PI * 2);
            ctx.fill();
            ctx.beginPath();
            ctx.arc(x + 3, y - 2, 2.2, 0, Math.PI * 2);
            ctx.fill();
            // 瞳孔
            ctx.fillStyle = '#1a1a2e';
            ctx.beginPath();
            ctx.arc(x - 2.5, y - 1.5, 1.1, 0, Math.PI * 2);
            ctx.fill();
            ctx.beginPath();
            ctx.arc(x + 3.5, y - 1.5, 1.1, 0, Math.PI * 2);
            ctx.fill();
          }
          break;
        }

        case 'fast': {
          // 三角形（朝向玩家）
          const angle = Math.atan2(
            engine.player.pos.y - y,
            engine.player.pos.x - x
          );
          ctx.save();
          ctx.translate(x, y);
          ctx.rotate(angle);
          ctx.beginPath();
          ctx.moveTo(e.size * 0.6, 0);
          ctx.lineTo(-e.size * 0.35, -e.size * 0.38);
          ctx.lineTo(-e.size * 0.35, e.size * 0.38);
          ctx.closePath();
          ctx.fill();

          if (!flashing) {
            ctx.fillStyle = '#fff';
            ctx.beginPath();
            ctx.arc(e.size * 0.1, -2, 1.8, 0, Math.PI * 2);
            ctx.fill();
            ctx.beginPath();
            ctx.arc(e.size * 0.1, 2, 1.8, 0, Math.PI * 2);
            ctx.fill();
          }
          ctx.restore();
          break;
        }

        case 'tank': {
          // 六边形
          ctx.beginPath();
          for (let i = 0; i < 6; i++) {
            const a = (Math.PI / 3) * i - Math.PI / 6;
            const px = x + Math.cos(a) * e.size * 0.55;
            const py = y + Math.sin(a) * e.size * 0.55;
            if (i === 0) ctx.moveTo(px, py);
            else ctx.lineTo(px, py);
          }
          ctx.closePath();
          ctx.fill();

          // 粗边框
          ctx.strokeStyle = flashing ? '#fff' : '#6a1b9a';
          ctx.lineWidth = 2.5;
          ctx.stroke();

          if (!flashing) {
            ctx.fillStyle = '#fff';
            ctx.beginPath();
            ctx.arc(x - 4, y - 2, 2.8, 0, Math.PI * 2);
            ctx.fill();
            ctx.beginPath();
            ctx.arc(x + 4, y - 2, 2.8, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = '#1a1a2e';
            ctx.beginPath();
            ctx.arc(x - 3.5, y - 1, 1.4, 0, Math.PI * 2);
            ctx.fill();
            ctx.beginPath();
            ctx.arc(x + 4.5, y - 1, 1.4, 0, Math.PI * 2);
            ctx.fill();
          }
          break;
        }
      }

      // 受伤时显示生命条
      if (e.hp < e.maxHp) {
        const barW = e.size * 1.2;
        const barH = 3;
        const barX = x - barW / 2;
        const barY = y - e.size * 0.55 - 10;

        ctx.fillStyle = COLORS.hpBarBg;
        ctx.fillRect(barX, barY, barW, barH);
        ctx.fillStyle = COLORS.hpBar;
        ctx.fillRect(barX, barY, barW * Math.max(0, e.hp / e.maxHp), barH);
      }
    }
  }

  // ===== 子弹 =====
  private drawProjectiles(ctx: CanvasRenderingContext2D, engine: GameEngine) {
    for (const p of engine.projectiles) {
      // 外发光
      ctx.fillStyle = 'rgba(255, 215, 0, 0.25)';
      ctx.beginPath();
      ctx.arc(p.pos.x, p.pos.y, p.size * 2.2, 0, Math.PI * 2);
      ctx.fill();

      // 主体
      ctx.fillStyle = COLORS.bullet;
      ctx.beginPath();
      ctx.arc(p.pos.x, p.pos.y, p.size, 0, Math.PI * 2);
      ctx.fill();

      // 高亮中心
      ctx.fillStyle = '#fffde7';
      ctx.beginPath();
      ctx.arc(p.pos.x, p.pos.y, p.size * 0.4, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // ===== 经验球 =====
  private drawXpOrbs(ctx: CanvasRenderingContext2D, engine: GameEngine, now: number) {
    for (const orb of engine.xpOrbs) {
      const pulse = 1 + Math.sin(now * 0.006 + orb.id * 0.7) * 0.2;
      const size = 5 * pulse;

      // 发光
      ctx.fillStyle = 'rgba(46, 204, 113, 0.25)';
      ctx.beginPath();
      ctx.arc(orb.pos.x, orb.pos.y, size * 2.2, 0, Math.PI * 2);
      ctx.fill();

      // 菱形
      ctx.fillStyle = COLORS.xpOrb;
      ctx.save();
      ctx.translate(orb.pos.x, orb.pos.y);
      ctx.rotate(Math.PI / 4);
      ctx.fillRect(-size / 2, -size / 2, size, size);
      ctx.restore();
    }
  }

  // ===== 粒子 =====
  private drawParticles(ctx: CanvasRenderingContext2D, engine: GameEngine) {
    for (const p of engine.particles) {
      ctx.globalAlpha = p.life;
      ctx.fillStyle = p.color;
      ctx.fillRect(
        p.pos.x - p.size / 2,
        p.pos.y - p.size / 2,
        p.size,
        p.size
      );
    }
    ctx.globalAlpha = 1;
  }

  // ===== 伤害数字 =====
  private drawDamageNumbers(ctx: CanvasRenderingContext2D, engine: GameEngine, now: number) {
    ctx.textAlign = 'center';
    for (const d of engine.damageNumbers) {
      const age = now - d.createdAt;
      const alpha = 1 - age / 800;
      const scale = age < 150 ? 1 + (1 - age / 150) * 0.3 : 1;

      ctx.globalAlpha = Math.max(0, alpha);
      ctx.font = `bold ${Math.round(14 * scale)}px monospace`;

      // 描边
      ctx.strokeStyle = 'rgba(0,0,0,0.6)';
      ctx.lineWidth = 3;
      ctx.strokeText(`${d.value}`, d.pos.x, d.pos.y);

      ctx.fillStyle = d.color;
      ctx.fillText(`${d.value}`, d.pos.x, d.pos.y);
    }
    ctx.globalAlpha = 1;
  }

  // ===== HUD =====
  private drawHUD(ctx: CanvasRenderingContext2D, engine: GameEngine) {
    const p = engine.player;
    const pad = 16;

    // ---- HP Bar ----
    const hpW = 200;
    const hpH = 16;
    const hpX = pad;
    const hpY = pad;

    // 背景
    ctx.fillStyle = 'rgba(0,0,0,0.5)';
    this.roundRect(ctx, hpX - 2, hpY - 2, hpW + 4, hpH + 4, 4);
    ctx.fill();

    ctx.fillStyle = COLORS.hpBarBg;
    ctx.fillRect(hpX, hpY, hpW, hpH);

    // 填充
    const hpRatio = Math.max(0, p.hp / p.stats.maxHp);
    const hpGrad = ctx.createLinearGradient(hpX, hpY, hpX, hpY + hpH);
    hpGrad.addColorStop(0, '#e74c3c');
    hpGrad.addColorStop(1, '#c0392b');
    ctx.fillStyle = hpGrad;
    ctx.fillRect(hpX, hpY, hpW * hpRatio, hpH);

    // HP 图标 + 文字
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 11px monospace';
    ctx.textAlign = 'left';
    ctx.fillText(`❤ ${Math.ceil(p.hp)} / ${p.stats.maxHp}`, hpX + 4, hpY + 12);

    // ---- XP Bar ----
    const xpW = 200;
    const xpH = 10;
    const xpX = pad;
    const xpY = hpY + hpH + 8;

    ctx.fillStyle = 'rgba(0,0,0,0.5)';
    this.roundRect(ctx, xpX - 2, xpY - 2, xpW + 4, xpH + 4, 3);
    ctx.fill();

    ctx.fillStyle = COLORS.xpBarBg;
    ctx.fillRect(xpX, xpY, xpW, xpH);

    const requiredXp = p.level * XP_PER_LEVEL;
    const xpRatio = Math.min(1, p.xp / requiredXp);
    const xpGrad = ctx.createLinearGradient(xpX, xpY, xpX, xpY + xpH);
    xpGrad.addColorStop(0, '#3498db');
    xpGrad.addColorStop(1, '#2980b9');
    ctx.fillStyle = xpGrad;
    ctx.fillRect(xpX, xpY, xpW * xpRatio, xpH);

    // 等级
    ctx.fillStyle = COLORS.textAccent;
    ctx.font = 'bold 12px monospace';
    ctx.textAlign = 'left';
    ctx.fillText(`Lv.${p.level}`, xpX + xpW + 8, xpY + 9);

    // ---- 右上角：波次 & 击杀 ----
    ctx.textAlign = 'right';
    ctx.fillStyle = COLORS.textPrimary;
    ctx.font = 'bold 14px monospace';
    ctx.fillText(
      `WAVE ${engine.waveState.currentWave + 1} / ${TOTAL_WAVES}`,
      CANVAS_WIDTH - pad, pad + 14
    );

    ctx.fillStyle = COLORS.textSecondary;
    ctx.font = '12px monospace';
    ctx.fillText(`击杀: ${p.kills}`, CANVAS_WIDTH - pad, pad + 32);
  }

  // ===== 波次公告 =====
  private drawWaveAnnouncement(ctx: CanvasRenderingContext2D, engine: GameEngine, now: number) {
    if (now > engine.waveAnnounceUntil) return;

    const remaining = engine.waveAnnounceUntil - now;
    const total = 2500;
    const elapsed = total - remaining;

    // 淡入淡出
    let alpha: number;
    if (elapsed < 300) {
      alpha = elapsed / 300;
    } else if (remaining < 500) {
      alpha = remaining / 500;
    } else {
      alpha = 1;
    }

    ctx.globalAlpha = Math.max(0, alpha);

    // 文字阴影
    ctx.fillStyle = 'rgba(0,0,0,0.5)';
    ctx.font = 'bold 40px monospace';
    ctx.textAlign = 'center';
    ctx.fillText(
      `⚔ WAVE ${engine.waveState.currentWave + 1}`,
      CANVAS_WIDTH / 2 + 2, CANVAS_HEIGHT / 2 - 58
    );

    ctx.fillStyle = COLORS.textAccent;
    ctx.fillText(
      `⚔ WAVE ${engine.waveState.currentWave + 1}`,
      CANVAS_WIDTH / 2, CANVAS_HEIGHT / 2 - 60
    );

    ctx.globalAlpha = 1;
  }

  // ===== 开始菜单 =====
  private drawMenu(ctx: CanvasRenderingContext2D, now: number) {
    ctx.fillStyle = 'rgba(0,0,0,0.75)';
    ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

    const cx = CANVAS_WIDTH / 2;
    const cy = CANVAS_HEIGHT / 2;

    // 标题脉冲
    const pulse = 1 + Math.sin(now * 0.003) * 0.04;
    ctx.save();
    ctx.translate(cx, cy - 80);
    ctx.scale(pulse, pulse);

    // 标题阴影
    ctx.fillStyle = 'rgba(0,0,0,0.4)';
    ctx.font = 'bold 50px monospace';
    ctx.textAlign = 'center';
    ctx.fillText('xieBrotato', 3, 3);

    // 标题
    ctx.fillStyle = COLORS.textAccent;
    ctx.fillText('xieBrotato', 0, 0);

    // 副标题
    ctx.fillStyle = COLORS.textSecondary;
    ctx.font = '16px monospace';
    ctx.fillText('🥔 xieBrotato 🥔', 0, 38);
    ctx.restore();

    // 开始提示（闪烁）
    if (Math.floor(now / 600) % 2 === 0) {
      ctx.fillStyle = COLORS.textPrimary;
      ctx.font = 'bold 20px monospace';
      ctx.textAlign = 'center';
      ctx.fillText('▶  点击开始游戏', cx, cy + 50);
    }

    // 操作说明
    ctx.fillStyle = COLORS.textSecondary;
    ctx.font = '13px monospace';
    ctx.textAlign = 'center';
    ctx.fillText('WASD / 方向键移动  |  自动瞄准射击  |  升级时选择强化', cx, cy + 110);

    // 装饰线
    ctx.strokeStyle = 'rgba(52, 152, 219, 0.3)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(cx - 180, cy + 80);
    ctx.lineTo(cx + 180, cy + 80);
    ctx.stroke();
  }

  // ===== 升级选择界面 =====
  private drawUpgradeScreen(ctx: CanvasRenderingContext2D, engine: GameEngine, now: number) {
    // 半透明遮罩
    ctx.fillStyle = 'rgba(0,0,0,0.7)';
    ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

    const cx = CANVAS_WIDTH / 2;

    // 标题
    ctx.fillStyle = COLORS.textAccent;
    ctx.font = 'bold 30px monospace';
    ctx.textAlign = 'center';
    ctx.fillText('⬆ 升级！选择一个强化', cx, 85);

    // 获取卡片位置
    const bounds = engine.getUpgradeCardBounds();
    const mousePos = engine.input.getMousePos();

    for (let i = 0; i < engine.upgradeOptions.length; i++) {
      const upgrade = engine.upgradeOptions[i];
      const b = bounds[i];

      const isHover =
        mousePos.x >= b.x && mousePos.x <= b.x + b.w &&
        mousePos.y >= b.y && mousePos.y <= b.y + b.h;

      // 卡片背景
      ctx.fillStyle = isHover ? 'rgba(52, 152, 219, 0.3)' : COLORS.upgradeCard;
      this.roundRect(ctx, b.x, b.y, b.w, b.h, 12);
      ctx.fill();

      // 卡片边框
      ctx.strokeStyle = isHover ? '#3498db' : 'rgba(52, 152, 219, 0.4)';
      ctx.lineWidth = isHover ? 2.5 : 1.5;
      this.roundRect(ctx, b.x, b.y, b.w, b.h, 12);
      ctx.stroke();

      // Hover 发光效果
      if (isHover) {
        ctx.shadowColor = '#3498db';
        ctx.shadowBlur = 15;
        this.roundRect(ctx, b.x, b.y, b.w, b.h, 12);
        ctx.stroke();
        ctx.shadowBlur = 0;
      }

      // 图标
      ctx.font = '42px serif';
      ctx.textAlign = 'center';
      ctx.fillText(upgrade.icon, b.x + b.w / 2, b.y + 70);

      // 名称
      ctx.fillStyle = COLORS.textPrimary;
      ctx.font = 'bold 15px monospace';
      ctx.fillText(upgrade.name, b.x + b.w / 2, b.y + 110);

      // 分割线
      ctx.strokeStyle = 'rgba(52, 152, 219, 0.2)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(b.x + 20, b.y + 122);
      ctx.lineTo(b.x + b.w - 20, b.y + 122);
      ctx.stroke();

      // 描述文字（自动换行）
      ctx.fillStyle = COLORS.textSecondary;
      ctx.font = '12px monospace';
      this.wrapText(ctx, upgrade.description, b.x + b.w / 2, b.y + 148, b.w - 28, 16);

      // Hover 提示
      if (isHover) {
        ctx.fillStyle = 'rgba(52, 152, 219, 0.9)';
        ctx.font = 'bold 13px monospace';
        ctx.fillText('▶ 点击选择', b.x + b.w / 2, b.y + b.h - 18);
      }
    }
  }

  // ===== 游戏结束 =====
  private drawGameOver(ctx: CanvasRenderingContext2D, engine: GameEngine) {
    ctx.fillStyle = 'rgba(0,0,0,0.8)';
    ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

    const cx = CANVAS_WIDTH / 2;
    const cy = CANVAS_HEIGHT / 2;

    // 标题
    ctx.fillStyle = '#e74c3c';
    ctx.font = 'bold 44px monospace';
    ctx.textAlign = 'center';
    ctx.fillText('游戏结束', cx, cy - 70);

    // 分割线
    ctx.strokeStyle = 'rgba(231, 76, 60, 0.4)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(cx - 120, cy - 45);
    ctx.lineTo(cx + 120, cy - 45);
    ctx.stroke();

    // 统计数据
    ctx.fillStyle = COLORS.textPrimary;
    ctx.font = '16px monospace';
    ctx.fillText(`波次:  ${engine.waveState.currentWave + 1} / ${TOTAL_WAVES}`, cx, cy - 10);
    ctx.fillText(`等级:  ${engine.player.level}`, cx, cy + 18);
    ctx.fillText(`击杀:  ${engine.player.kills}`, cx, cy + 46);

    // 重新开始提示
    ctx.fillStyle = COLORS.textSecondary;
    ctx.font = 'bold 16px monospace';
    ctx.fillText('点击重新开始', cx, cy + 100);
  }

  // ===== 胜利 =====
  private drawVictory(ctx: CanvasRenderingContext2D, engine: GameEngine, now: number) {
    ctx.fillStyle = 'rgba(0,0,0,0.75)';
    ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

    const cx = CANVAS_WIDTH / 2;
    const cy = CANVAS_HEIGHT / 2;

    // 标题脉冲
    const pulse = 1 + Math.sin(now * 0.005) * 0.05;
    ctx.save();
    ctx.translate(cx, cy - 70);
    ctx.scale(pulse, pulse);

    ctx.fillStyle = COLORS.textAccent;
    ctx.font = 'bold 46px monospace';
    ctx.textAlign = 'center';
    ctx.fillText('🎉 胜利！', 0, 0);
    ctx.restore();

    // 分割线
    ctx.strokeStyle = 'rgba(241, 196, 15, 0.3)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(cx - 120, cy - 35);
    ctx.lineTo(cx + 120, cy - 35);
    ctx.stroke();

    // 统计数据
    ctx.fillStyle = COLORS.textPrimary;
    ctx.font = '16px monospace';
    ctx.textAlign = 'center';
    ctx.fillText(`最终等级:  ${engine.player.level}`, cx, cy + 5);
    ctx.fillText(`总击杀:  ${engine.player.kills}`, cx, cy + 33);

    // 重玩提示
    ctx.fillStyle = COLORS.textSecondary;
    ctx.font = 'bold 16px monospace';
    ctx.fillText('点击再来一局', cx, cy + 90);
  }

  // ===== 工具方法 =====

  private roundRect(
    ctx: CanvasRenderingContext2D,
    x: number, y: number, w: number, h: number, r: number
  ) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.lineTo(x + w - r, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + r);
    ctx.lineTo(x + w, y + h - r);
    ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    ctx.lineTo(x + r, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - r);
    ctx.lineTo(x, y + r);
    ctx.quadraticCurveTo(x, y, x + r, y);
    ctx.closePath();
  }

  private wrapText(
    ctx: CanvasRenderingContext2D,
    text: string, x: number, y: number,
    maxWidth: number, lineHeight: number
  ) {
    const chars = text.split('');
    let line = '';
    let currentY = y;

    for (const char of chars) {
      const testLine = line + char;
      if (ctx.measureText(testLine).width > maxWidth && line.length > 0) {
        ctx.fillText(line, x, currentY);
        line = char;
        currentY += lineHeight;
      } else {
        line = testLine;
      }
    }
    ctx.fillText(line, x, currentY);
  }
}
