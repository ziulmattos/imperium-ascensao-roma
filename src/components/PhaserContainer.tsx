import { useEffect, useRef } from 'react';
import Phaser from 'phaser';
import { BootScene } from '@/scenes/BootScene';
import { StrategicMapScene } from '@/scenes/StrategicMapScene';
import { BattleScene } from '@/scenes/BattleScene';

interface PhaserContainerProps {
  mode: 'campaign' | 'battle';
}

export function PhaserContainer({ mode }: PhaserContainerProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const gameRef = useRef<Phaser.Game | null>(null);

  useEffect(() => {
    if (!containerRef.current || gameRef.current) return;

    const initialTarget = mode === 'battle' ? 'BattleScene' : 'StrategicMapScene';
    const game = new Phaser.Game({
      type: Phaser.AUTO,
      parent: containerRef.current,
      backgroundColor: '#163A54',
      render: {
        antialias: true,
        pixelArt: false,
      },
      scale: {
        mode: Phaser.Scale.RESIZE,
        width: containerRef.current.clientWidth || window.innerWidth,
        height: containerRef.current.clientHeight || window.innerHeight,
      },
      scene: [BootScene, StrategicMapScene, BattleScene],
      audio: { noAudio: true },
    });

    game.registry.set('bootDone', false);
    game.registry.set('desiredScene', initialTarget);
    gameRef.current = game;

    return () => {
      game.destroy(true);
      gameRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const game = gameRef.current;
    if (!game) return;

    const target = mode === 'battle' ? 'BattleScene' : 'StrategicMapScene';
    const other = mode === 'battle' ? 'StrategicMapScene' : 'BattleScene';

    game.registry.set('desiredScene', target);

    const switchScene = () => {
      // Nunca interromper o preload do BootScene; ele iniciará desiredScene ao finalizar
      if (!game.registry.get('bootDone')) return;
      if (game.scene.isActive(other)) {
        game.scene.stop(other);
      }
      if (!game.scene.isActive(target)) {
        game.scene.start(target);
      }
    };

    if (game.isBooted) {
      switchScene();
    } else {
      game.events.once('ready', switchScene);
    }
  }, [mode]);

  return (
    <div
      ref={containerRef}
      data-testid="phaser-canvas-container"
      className="absolute inset-0 w-full h-full overflow-hidden"
    />
  );
}
