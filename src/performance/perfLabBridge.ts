import type Phaser from 'phaser';
import type { BattleSimOptions } from '@/battle/battleEngine';
import type { BattleState } from '@/core/types';
import type { PerfFrameRenderCounts } from './types';

/**
 * Ponte mutavel e livre de React/Zustand para ligar o laboratorio de performance
 * a instancia unica do Phaser e a BattleScene sem publicar amostras por quadro.
 */
class PerfLabBridge {
  public isActive = false;
  public isRunning = false;
  public battle: BattleState | null = null;
  public atmosphereEnabled = true;
  public shadowsEnabled = true;
  public simOptions: BattleSimOptions | undefined = undefined;
  public game: Phaser.Game | null = null;

  public readonly reusableCounts: PerfFrameRenderCounts = {
    simulatedSoldiers: 0,
    activeFormations: 0,
    preparedTroopMiniatures: 0,
    inCameraTroopMiniatures: 0,
    officersDrawn: 0,
    bannersDrawn: 0,
    projectilesDrawn: 0,
    vfxActive: 0,
  };

  public onSceneCreated: ((scene: Phaser.Scene) => void) | null = null;
  public onSceneStep:
    | ((simCpuMs: number, renderPrepCpuMs: number, counts: PerfFrameRenderCounts) => void)
    | null = null;
  public onBattleFinished: (() => void) | null = null;
  public tickScriptedMarch: ((battle: BattleState) => void) | null = null;
  public onGameRegistered: ((game: Phaser.Game) => void) | null = null;

  public registerGame(game: Phaser.Game): void {
    this.game = game;
    this.onGameRegistered?.(game);
  }

  public unregisterGame(game: Phaser.Game): void {
    if (this.game === game) {
      this.game = null;
    }
  }

  public resetCounts(): void {
    this.reusableCounts.simulatedSoldiers = 0;
    this.reusableCounts.activeFormations = 0;
    this.reusableCounts.preparedTroopMiniatures = 0;
    this.reusableCounts.inCameraTroopMiniatures = 0;
    this.reusableCounts.officersDrawn = 0;
    this.reusableCounts.bannersDrawn = 0;
    this.reusableCounts.projectilesDrawn = 0;
    this.reusableCounts.vfxActive = 0;
  }

  public clearCallbacks(): void {
    this.onSceneCreated = null;
    this.onSceneStep = null;
    this.onBattleFinished = null;
    this.tickScriptedMarch = null;
    this.onGameRegistered = null;
  }

  public reset(): void {
    this.isActive = false;
    this.isRunning = false;
    this.battle = null;
    this.atmosphereEnabled = true;
    this.shadowsEnabled = true;
    this.simOptions = undefined;
    this.resetCounts();
    this.clearCallbacks();
  }
}

export const perfLabBridge = new PerfLabBridge();
