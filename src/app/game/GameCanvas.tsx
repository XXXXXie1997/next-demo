'use client';

import { useRef, useEffect } from 'react';
import { GameEngine } from './GameEngine';
import { Renderer } from './Renderer';
import { CANVAS_WIDTH, CANVAS_HEIGHT } from './constants';

export default function GameCanvas() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const engine = new GameEngine(canvas);
    const renderer = new Renderer(canvas);
    let animId: number;

    function gameLoop(timestamp: number) {
      engine.update(timestamp);
      renderer.render(engine, timestamp);

      // 根据游戏状态切换鼠标样式
      if (engine.gameState === 'playing') {
        canvas!.style.cursor = 'crosshair';
      } else if (engine.gameState === 'upgrading') {
        const bounds = engine.getUpgradeCardBounds();
        const mp = engine.input.getMousePos();
        const overCard = bounds.some(
          b => mp.x >= b.x && mp.x <= b.x + b.w && mp.y >= b.y && mp.y <= b.y + b.h
        );
        canvas!.style.cursor = overCard ? 'pointer' : 'default';
      } else {
        canvas!.style.cursor = 'pointer';
      }

      animId = requestAnimationFrame(gameLoop);
    }

    animId = requestAnimationFrame(gameLoop);

    const handleClick = (e: MouseEvent) => {
      const rect = canvas.getBoundingClientRect();
      const scaleX = canvas.width / rect.width;
      const scaleY = canvas.height / rect.height;
      engine.handleClick(
        (e.clientX - rect.left) * scaleX,
        (e.clientY - rect.top) * scaleY
      );
    };

    canvas.addEventListener('click', handleClick);

    return () => {
      cancelAnimationFrame(animId);
      canvas.removeEventListener('click', handleClick);
      engine.destroy();
    };
  }, []);

  return (
    <div
      style={{
        display: 'flex',
        justifyContent: 'center',
        alignItems: 'center',
        width: '100vw',
        height: '100vh',
        background: '#1a1a2e',
      }}
    >
      <canvas
        ref={canvasRef}
        width={CANVAS_WIDTH}
        height={CANVAS_HEIGHT}
        style={{
          maxWidth: '100%',
          maxHeight: '100%',
          imageRendering: 'pixelated',
          cursor: 'pointer',
        }}
      />
    </div>
  );
}
