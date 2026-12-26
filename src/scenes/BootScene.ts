import Phaser from 'phaser';
import { registerMapSprites } from './art/mapSpriteFactory';
import { registerBattleSprites } from './art/battleSpriteFactory';
import {
  ALL_BATTLE_ENV_THEMES,
  getTerrainAssetPath,
  registerBattleEnvProps,
} from './art/battleEnvironmentRenderer';

export class BootScene extends Phaser.Scene {
  constructor() {
    super('BootScene');
  }

  preload(): void {
    // Texturas cartográficas e terrenos panorâmicos de batalha (caminhos relativos para GitHub Pages)
    this.load.image('tex_ocean_mediterranean', './assets/images/tex_ocean_mediterranean.jpg');
    this.load.image('tex_land_mediterranean', './assets/images/tex_land_mediterranean.jpg');
    this.load.image('tex_land_forest_north', './assets/images/tex_land_forest_north.jpg');
    this.load.image('tex_land_arid_africa', './assets/images/tex_land_arid_africa.jpg');
    this.load.image('battle_terrain_plains', './assets/images/battle_terrain_plains.jpg');
    this.load.image('battle_terrain_hills', './assets/images/battle_terrain_hills.jpg');
    this.load.image('battle_terrain_forest', './assets/images/battle_terrain_forest.jpg');
    this.load.image('battle_terrain_desert', './assets/images/battle_terrain_desert.jpg');
    for (const theme of ALL_BATTLE_ENV_THEMES) {
      this.load.image(`terrain_${theme}`, getTerrainAssetPath(theme));
    }
    this.load.atlas(
      'hd_units_atlas',
      './assets/sprites/hd_units_atlas.webp',
      './assets/sprites/hd_units_atlas.json',
    );
  }

  create(): void {
    registerMapSprites(this);
    registerBattleSprites(this);
    registerBattleEnvProps(this);

    this.registry.set('bootDone', true);
    const desired = (this.registry.get('desiredScene') as string | undefined) || 'StrategicMapScene';
    this.scene.start(desired);
  }
}
