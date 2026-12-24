import Phaser from 'phaser';

export class BootScene extends Phaser.Scene {
  constructor() {
    super('BootScene');
  }

  create(): void {
    // Textura suave de poeira dourada para marchas e batalhas
    if (!this.textures.exists('dust_particle')) {
      const g = this.make.graphics({ x: 0, y: 0 });
      g.fillStyle(0xd8c399, 0.7);
      g.fillCircle(8, 8, 7);
      g.fillStyle(0xf5ead2, 0.45);
      g.fillCircle(7, 7, 4);
      g.generateTexture('dust_particle', 16, 16);
      g.destroy();
    }

    // Textura de nuvem suave
    if (!this.textures.exists('cloud_shadow')) {
      const g = this.make.graphics({ x: 0, y: 0 });
      g.fillStyle(0x1e1812, 0.16);
      g.fillEllipse(110, 62, 160, 74);
      g.fillEllipse(70, 56, 98, 56);
      g.fillEllipse(152, 68, 108, 54);
      g.generateTexture('cloud_shadow', 220, 124);
      g.destroy();
    }

    this.scene.start('StrategicMapScene');
  }
}
