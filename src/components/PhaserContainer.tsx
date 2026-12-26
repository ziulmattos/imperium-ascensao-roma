import { useEffect, useRef } from 'react';
import Phaser from 'phaser';
import { BootScene } from '@/scenes/BootScene';
import { StrategicMapScene } from '@/scenes/StrategicMapScene';
import { BattleScene } from '@/scenes/BattleScene';
import { perfLabBridge } from '@/performance/perfLabBridge';

interface PhaserContainerProps {
  mode: 'campaign' | 'battle' | 'perf_lab';
  battleSeq?: number;
}

export function PhaserContainer({ mode, battleSeq = 0 }: PhaserContainerProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const gameRef = useRef<Phaser.Game | null>(null);
  const lastBattleSeqRef = useRef<number>(battleSeq);

  useEffect(() => {
    if (!containerRef.current || gameRef.current) return;

    const containerEl = containerRef.current;
    containerEl.dataset.bootDone = 'false';
    containerEl.dataset.activeScene = '';

    const initialTarget =
      mode === 'battle' || mode === 'perf_lab' ? 'BattleScene' : 'StrategicMapScene';
    const game = new Phaser.Game({
      type: Phaser.AUTO,
      parent: containerEl,
      backgroundColor: '#163A54',
      render: {
        antialias: true,
        pixelArt: false,
      },
      scale: {
        mode: Phaser.Scale.RESIZE,
        width: containerEl.clientWidth || window.innerWidth,
        height: containerEl.clientHeight || window.innerHeight,
      },
      scene: [BootScene, StrategicMapScene, BattleScene],
      audio: { noAudio: true },
    });

    const syncBootDone = (value: unknown) => {
      containerEl.dataset.bootDone = value ? 'true' : 'false';
    };
    const onBootDoneChanged = (_parent: unknown, value: unknown) => {
      syncBootDone(value);
    };

    const sceneCleanupFns: Array<() => void> = [];
    const bindSceneLifecycle = () => {
      syncBootDone(game.registry.get('bootDone'));
      for (const sceneKey of ['StrategicMapScene', 'BattleScene'] as const) {
        try {
          const sc = game.scene.getScene(sceneKey);
          if (!sc) continue;
          const onCreate = () => {
            containerEl.dataset.activeScene = sceneKey;
          };
          const onShutdown = () => {
            if (containerEl.dataset.activeScene === sceneKey) {
              containerEl.dataset.activeScene = '';
            }
          };
          sc.events.on(Phaser.Scenes.Events.CREATE, onCreate);
          sc.events.on(Phaser.Scenes.Events.SHUTDOWN, onShutdown);
          if (game.scene.isActive(sceneKey)) {
            containerEl.dataset.activeScene = sceneKey;
          }
          sceneCleanupFns.push(() => {
            sc.events.off(Phaser.Scenes.Events.CREATE, onCreate);
            sc.events.off(Phaser.Scenes.Events.SHUTDOWN, onShutdown);
          });
        } catch {
          // Ignora caso a cena ja esteja em destruicao
        }
      }
    };

    game.registry.set('bootDone', false);
    game.registry.set('desiredScene', initialTarget);
    game.registry.events.on('changedata-bootDone', onBootDoneChanged);
    game.events.once('ready', bindSceneLifecycle);
    lastBattleSeqRef.current = battleSeq;
    gameRef.current = game;
    perfLabBridge.registerGame(game);

    return () => {
      game.events.off('ready', bindSceneLifecycle);
      game.registry.events.off('changedata-bootDone', onBootDoneChanged);
      for (const cleanup of sceneCleanupFns) cleanup();
      containerEl.dataset.bootDone = 'false';
      containerEl.dataset.activeScene = '';
      perfLabBridge.unregisterGame(game);
      game.destroy(true);
      gameRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const game = gameRef.current;
    if (!game) return;

    const target = mode === 'battle' || mode === 'perf_lab' ? 'BattleScene' : 'StrategicMapScene';
    const other = target === 'BattleScene' ? 'StrategicMapScene' : 'BattleScene';

    game.registry.set('desiredScene', target);

    const switchScene = () => {
      // Nunca interromper o preload do BootScene; ele iniciará desiredScene ao finalizar
      if (!game.registry.get('bootDone')) return;
      if (game.scene.isActive(other)) {
        game.scene.stop(other);
      }
      const shouldRestartBattle =
        target === 'BattleScene' && battleSeq !== lastBattleSeqRef.current;
      if (shouldRestartBattle) {
        lastBattleSeqRef.current = battleSeq;
        game.scene.start('BattleScene');
        return;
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
  }, [mode, battleSeq]);

  return (
    <div
      ref={containerRef}
      data-testid="phaser-canvas-container"
      data-boot-done="false"
      data-active-scene=""
      className="absolute inset-0 w-full h-full overflow-hidden"
    />
  );
}
