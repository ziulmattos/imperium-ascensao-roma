import Phaser from 'phaser';

function createCanvasTexture(
  scene: Phaser.Scene,
  key: string,
  width: number,
  height: number,
  draw: (ctx: CanvasRenderingContext2D, w: number, h: number) => void,
): void {
  if (scene.textures.exists(key)) return;
  const tex = scene.textures.createCanvas(key, width, height);
  if (!tex) return;
  const ctx = tex.getContext();
  ctx.clearRect(0, 0, width, height);
  draw(ctx, width, height);
  tex.refresh();
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
): void {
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

function drawRomanVilla(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  roofColor: string,
  wallColor = '#EFE5D0',
): void {
  ctx.fillStyle = 'rgba(20, 14, 10, 0.35)';
  ctx.fillRect(x + 2, y + 3, w, h);
  ctx.fillStyle = wallColor;
  ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = '#6E5A44';
  ctx.lineWidth = 0.8;
  ctx.strokeRect(x, y, w, h);

  ctx.fillStyle = roofColor;
  ctx.beginPath();
  ctx.moveTo(x - 1.5, y);
  ctx.lineTo(x + w / 2, y - h * 0.65);
  ctx.lineTo(x + w + 1.5, y);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(55, 22, 16, 0.55)';
  ctx.stroke();
}

function drawTemple(ctx: CanvasRenderingContext2D, cx: number, cy: number, scale: number, roofColor: string): void {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(scale, scale);

  // Base podium
  ctx.fillStyle = '#D8CCB4';
  ctx.fillRect(-18, 2, 36, 7);
  ctx.fillStyle = '#F5EDE0';
  ctx.fillRect(-16, -2, 32, 4);

  // Dark inner cella
  ctx.fillStyle = '#3B2B1E';
  ctx.fillRect(-12, -16, 24, 14);

  // Columns
  ctx.fillStyle = '#F7F1E5';
  for (let i = -11; i <= 11; i += 5.5) {
    ctx.fillRect(i - 1.2, -16, 2.4, 14);
  }

  // Entablature & pediment
  ctx.fillStyle = '#E6D8BC';
  ctx.fillRect(-17, -19, 34, 3.5);
  ctx.fillStyle = roofColor;
  ctx.beginPath();
  ctx.moveTo(-19, -19);
  ctx.lineTo(0, -31);
  ctx.lineTo(19, -19);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#C9A227';
  ctx.lineWidth = 1.2;
  ctx.stroke();

  // Pediment gold triangle
  ctx.fillStyle = '#EFE3C8';
  ctx.beginPath();
  ctx.moveTo(-13, -19.5);
  ctx.lineTo(0, -27);
  ctx.lineTo(13, -19.5);
  ctx.closePath();
  ctx.fill();

  ctx.restore();
}

function drawAmphitheater(ctx: CanvasRenderingContext2D, cx: number, cy: number, rx: number, ry: number): void {
  ctx.save();
  ctx.translate(cx, cy);
  // Shadow
  ctx.fillStyle = 'rgba(20, 14, 10, 0.38)';
  ctx.beginPath();
  ctx.ellipse(3, 5, rx + 2, ry + 1, 0, 0, Math.PI * 2);
  ctx.fill();

  // Outer wall
  ctx.fillStyle = '#C9B79B';
  ctx.beginPath();
  ctx.ellipse(0, 2, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#6B5238';
  ctx.lineWidth = 1.2;
  ctx.stroke();

  // Upper travertine ring
  ctx.fillStyle = '#EAE0CC';
  ctx.beginPath();
  ctx.ellipse(0, -2, rx * 0.94, ry * 0.88, 0, 0, Math.PI * 2);
  ctx.fill();

  // Seating bowl
  ctx.fillStyle = '#8F7A60';
  ctx.beginPath();
  ctx.ellipse(0, -2, rx * 0.68, ry * 0.62, 0, 0, Math.PI * 2);
  ctx.fill();

  // Arena floor
  ctx.fillStyle = '#D9BE8C';
  ctx.beginPath();
  ctx.ellipse(0, -1, rx * 0.42, ry * 0.36, 0, 0, Math.PI * 2);
  ctx.fill();

  // Arches rim hint
  ctx.strokeStyle = '#4B3A29';
  ctx.lineWidth = 1;
  for (let a = 0.2; a < Math.PI - 0.1; a += 0.38) {
    const ax = Math.cos(a) * rx * 0.92;
    const ay = Math.sin(a) * ry * 0.82;
    ctx.beginPath();
    ctx.arc(ax, ay + 1, 1.8, Math.PI, 0);
    ctx.stroke();
  }
  ctx.restore();
}

export function registerMapSprites(scene: Phaser.Scene): void {
  // Poeira radial dourada suave
  createCanvasTexture(scene, 'dust_particle', 24, 24, (ctx, w, h) => {
    const grad = ctx.createRadialGradient(w / 2, h / 2, 1, w / 2, h / 2, w / 2);
    grad.addColorStop(0, 'rgba(247, 232, 198, 0.88)');
    grad.addColorStop(0.5, 'rgba(216, 187, 134, 0.46)');
    grad.addColorStop(1, 'rgba(180, 148, 98, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);
  });

  // Nuvem volumétrica clara
  createCanvasTexture(scene, 'cloud_volumetric', 320, 180, (ctx) => {
    const puffs = [
      [110, 96, 62, 38],
      [162, 78, 76, 48],
      [214, 98, 58, 36],
      [78, 108, 42, 26],
      [246, 110, 40, 24],
    ];
    for (const [x, y, rx, ry] of puffs) {
      const g = ctx.createRadialGradient(x - 10, y - 10, 6, x, y, rx);
      g.addColorStop(0, 'rgba(255, 250, 238, 0.42)');
      g.addColorStop(0.6, 'rgba(235, 224, 204, 0.22)');
      g.addColorStop(1, 'rgba(220, 210, 190, 0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  });

  // Sombra suave da nuvem sobre a maquete
  createCanvasTexture(scene, 'cloud_shadow_soft', 320, 180, (ctx) => {
    const puffs = [
      [110, 98, 66, 40],
      [162, 84, 80, 50],
      [216, 102, 62, 38],
    ];
    for (const [x, y, rx, ry] of puffs) {
      const g = ctx.createRadialGradient(x, y, 8, x, y, rx);
      g.addColorStop(0, 'rgba(18, 14, 10, 0.26)');
      g.addColorStop(0.65, 'rgba(18, 14, 10, 0.12)');
      g.addColorStop(1, 'rgba(18, 14, 10, 0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  });

  // Compatibilidade com cloud_shadow legado
  createCanvasTexture(scene, 'cloud_shadow', 220, 124, (ctx) => {
    const g = ctx.createRadialGradient(110, 62, 12, 110, 62, 96);
    g.addColorStop(0, 'rgba(20, 16, 12, 0.22)');
    g.addColorStop(1, 'rgba(20, 16, 12, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.ellipse(110, 62, 96, 50, 0, 0, Math.PI * 2);
    ctx.fill();
  });

  // Cidade Imperial de Roma (Coliseu, Templo de Júpiter, Aqueduto e Villas)
  createCanvasTexture(scene, 'city_rome', 128, 128, (ctx) => {
    // Sombra base da colina urbana
    ctx.fillStyle = 'rgba(20, 13, 8, 0.45)';
    ctx.beginPath();
    ctx.ellipse(66, 80, 48, 25, 0, 0, Math.PI * 2);
    ctx.fill();

    // Base de mármore / platô
    const plateauGrad = ctx.createRadialGradient(58, 66, 8, 64, 72, 46);
    plateauGrad.addColorStop(0, '#E9DEC5');
    plateauGrad.addColorStop(1, '#B39F7E');
    ctx.fillStyle = plateauGrad;
    ctx.beginPath();
    ctx.ellipse(64, 72, 44, 22, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#6E5538';
    ctx.lineWidth = 1.6;
    ctx.stroke();

    // Aqueduto romano saindo à direita
    ctx.fillStyle = '#D7C7AB';
    ctx.fillRect(82, 56, 30, 8);
    ctx.strokeStyle = '#6E5538';
    ctx.lineWidth = 1;
    for (let x = 84; x <= 106; x += 7) {
      ctx.fillStyle = '#52402F';
      ctx.fillRect(x, 59, 4, 5);
    }

    // Casas e fóruns
    drawRomanVilla(ctx, 26, 60, 15, 10, '#A5382A');
    drawRomanVilla(ctx, 41, 71, 14, 9, '#9C3024');
    drawRomanVilla(ctx, 64, 73, 16, 10, '#B04230');
    drawRomanVilla(ctx, 81, 66, 14, 9, '#983226');

    // Anfiteatro / Coliseu
    drawAmphitheater(ctx, 90, 56, 17, 11);

    // Templo de Júpiter Capitolino
    drawTemple(ctx, 55, 58, 1.05, '#9B1F1F');

    // Muralha frontal sutil com torres
    ctx.strokeStyle = '#755B3D';
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.ellipse(64, 74, 44, 22, 0, 0.25, Math.PI - 0.25);
    ctx.stroke();
    ctx.strokeStyle = '#E6D9BE';
    ctx.lineWidth = 1.4;
    ctx.stroke();

    // Águia dourada no cume do templo
    ctx.fillStyle = '#E7C96E';
    ctx.beginPath();
    ctx.arc(55, 23, 3.2, 0, Math.PI * 2);
    ctx.fill();
  });

  // Cidade Romana Provincial
  createCanvasTexture(scene, 'city_roman', 128, 128, (ctx) => {
    ctx.fillStyle = 'rgba(20, 13, 8, 0.4)';
    ctx.beginPath();
    ctx.ellipse(66, 80, 34, 18, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#DED1B5';
    ctx.beginPath();
    ctx.ellipse(64, 74, 31, 16, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#6E5538';
    ctx.lineWidth = 1.4;
    ctx.stroke();

    drawRomanVilla(ctx, 38, 66, 13, 9, '#A5382A');
    drawRomanVilla(ctx, 74, 67, 14, 9, '#9A2E22');
    drawRomanVilla(ctx, 54, 73, 15, 8, '#B04632');
    drawTemple(ctx, 64, 62, 0.88, '#8B1E1E');
  });

  // Cidade Cartaginesa (Cidadela de Byrsa e cúpula ocre/azul púnica)
  createCanvasTexture(scene, 'city_carthage', 128, 128, (ctx) => {
    ctx.fillStyle = 'rgba(18, 14, 10, 0.42)';
    ctx.beginPath();
    ctx.ellipse(66, 80, 37, 19, 0, 0, Math.PI * 2);
    ctx.fill();

    // Base arenito quente
    ctx.fillStyle = '#DFC496';
    ctx.beginPath();
    ctx.ellipse(64, 74, 34, 17, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#7A5B32';
    ctx.lineWidth = 1.4;
    ctx.stroke();

    // Blocos púnicos terracota e ocre
    drawRomanVilla(ctx, 35, 65, 14, 10, '#C8A35F', '#EAD5AD');
    drawRomanVilla(ctx, 75, 65, 14, 10, '#225E80', '#E8D3A8');
    // Torre cidadela
    ctx.fillStyle = '#E6CE9E';
    ctx.fillRect(54, 42, 20, 26);
    ctx.strokeStyle = '#6D5029';
    ctx.lineWidth = 1.2;
    ctx.strokeRect(54, 42, 20, 26);

    // Cúpula púnica azul-marinho e ouro
    ctx.fillStyle = '#1F5B7A';
    ctx.beginPath();
    ctx.arc(64, 42, 11, Math.PI, 0);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#E7C96E';
    ctx.lineWidth = 1.2;
    ctx.stroke();

    // Crescente dourado
    ctx.fillStyle = '#E7C96E';
    ctx.beginPath();
    ctx.arc(64, 27, 3.2, 0, Math.PI * 2);
    ctx.fill();
    // Minarete/torre lateral
    ctx.fillStyle = '#D4B684';
    ctx.fillRect(46, 52, 8, 18);
    ctx.fillStyle = '#1F5B7A';
    ctx.fillRect(45, 49, 10, 4);
  });

  // Oppidum Gaulês (Paliçada de madeira, salão tribal e casas redondas de colmo)
  createCanvasTexture(scene, 'city_gaul', 128, 128, (ctx) => {
    ctx.fillStyle = 'rgba(18, 14, 10, 0.42)';
    ctx.beginPath();
    ctx.ellipse(66, 80, 36, 18, 0, 0, Math.PI * 2);
    ctx.fill();

    // Base terra e musgo
    ctx.fillStyle = '#998B63';
    ctx.beginPath();
    ctx.ellipse(64, 74, 33, 16, 0, 0, Math.PI * 2);
    ctx.fill();

    // Paliçada de madeira ao redor
    ctx.strokeStyle = '#4A331C';
    ctx.lineWidth = 1.6;
    for (let a = 0; a < Math.PI * 2; a += 0.24) {
      const px = 64 + Math.cos(a) * 31;
      const py = 74 + Math.sin(a) * 14.5;
      ctx.fillStyle = '#6A4B2A';
      ctx.fillRect(px - 1.5, py - 8, 3, 9);
    }

    // Casas redondas celtas com telhado cônico de colmo
    const huts = [
      [48, 69, 11],
      [79, 70, 10],
      [64, 62, 16],
    ];
    for (const [hx, hy, hr] of huts) {
      ctx.fillStyle = '#A8885C';
      ctx.fillRect(hx - hr * 0.72, hy - 5, hr * 1.44, 10);
      ctx.fillStyle = hr > 13 ? '#3F6238' : '#7B6842';
      ctx.beginPath();
      ctx.moveTo(hx - hr, hy - 4);
      ctx.lineTo(hx, hy - hr * 1.35);
      ctx.lineTo(hx + hr, hy - 4);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#3B2814';
      ctx.lineWidth = 1.1;
      ctx.stroke();
    }
    // Estandarte verde
    ctx.strokeStyle = '#D8B44B';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(64, 41);
    ctx.lineTo(64, 26);
    ctx.stroke();
    ctx.fillStyle = '#3F6238';
    ctx.fillRect(64, 26, 12, 8);
  });

  // Cidade Macedônia / Helênica (Acrópole de mármore com templo dórico púrpura)
  createCanvasTexture(scene, 'city_macedon', 128, 128, (ctx) => {
    ctx.fillStyle = 'rgba(18, 14, 18, 0.42)';
    ctx.beginPath();
    ctx.ellipse(66, 80, 36, 19, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#E5DEC9';
    ctx.beginPath();
    ctx.ellipse(64, 74, 33, 17, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#6A5B48';
    ctx.lineWidth = 1.4;
    ctx.stroke();

    drawRomanVilla(ctx, 35, 67, 13, 9, '#5A3E7A', '#F1ECE0');
    drawRomanVilla(ctx, 76, 67, 14, 9, '#493066', '#EDE7DA');
    drawTemple(ctx, 64, 62, 1.0, '#5A3E7A');

    // Sol dourado de Vergina no frontão
    ctx.fillStyle = '#E0C36A';
    ctx.beginPath();
    ctx.arc(64, 31, 3.4, 0, Math.PI * 2);
    ctx.fill();
  });

  // Cidade Ptolomaica / Egípcia (Arenito dourado, obelisco, palácio e pirâmide)
  createCanvasTexture(scene, 'city_egypt', 128, 128, (ctx) => {
    ctx.fillStyle = 'rgba(20, 14, 8, 0.40)';
    ctx.beginPath();
    ctx.ellipse(66, 80, 38, 19, 0, 0, Math.PI * 2);
    ctx.fill();

    // Silhueta de pirâmide ao fundo
    ctx.fillStyle = '#D7B46E';
    ctx.beginPath();
    ctx.moveTo(88, 30);
    ctx.lineTo(108, 66);
    ctx.lineTo(68, 66);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#A88240';
    ctx.beginPath();
    ctx.moveTo(88, 30);
    ctx.lineTo(108, 66);
    ctx.lineTo(88, 66);
    ctx.closePath();
    ctx.fill();

    // Platô arenito
    ctx.fillStyle = '#E5CB92';
    ctx.beginPath();
    ctx.ellipse(62, 74, 34, 17, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#7C5D2B';
    ctx.lineWidth = 1.4;
    ctx.stroke();

    // Palácio alexandrino em azul lápis-lazúli e ouro
    drawRomanVilla(ctx, 35, 65, 16, 11, '#26658A', '#F1E2BC');
    drawRomanVilla(ctx, 64, 67, 17, 10, '#B8862D', '#EDD9AC');

    // Obelisco dourado
    ctx.fillStyle = '#F2DFA8';
    ctx.strokeStyle = '#7D5C26';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(57, 25);
    ctx.lineTo(61, 32);
    ctx.lineTo(62, 68);
    ctx.lineTo(52, 68);
    ctx.lineTo(53, 32);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#E7C96E';
    ctx.beginPath();
    ctx.moveTo(57, 22);
    ctx.lineTo(61, 30);
    ctx.lineTo(53, 30);
    ctx.closePath();
    ctx.fill();
  });

  // Cidadela Selêucida / Oriental-Helenística (Terraços terracota e cúpula de bronze)
  createCanvasTexture(scene, 'city_seleucid', 128, 128, (ctx) => {
    ctx.fillStyle = 'rgba(18, 12, 8, 0.42)';
    ctx.beginPath();
    ctx.ellipse(66, 80, 38, 19, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#DFC197';
    ctx.beginPath();
    ctx.ellipse(64, 74, 34, 17, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#6D4323';
    ctx.lineWidth = 1.4;
    ctx.stroke();

    // Terraços escalonados
    ctx.fillStyle = '#C99B69';
    ctx.fillRect(42, 62, 44, 12);
    ctx.strokeStyle = '#6A3E1E';
    ctx.lineWidth = 1.1;
    ctx.strokeRect(42, 62, 44, 12);

    ctx.fillStyle = '#DFB684';
    ctx.fillRect(50, 48, 28, 15);
    ctx.strokeRect(50, 48, 28, 15);

    // Arcos
    ctx.fillStyle = '#3F2714';
    for (const ax of [55, 64, 73]) {
      ctx.beginPath();
      ctx.arc(ax, 63, 2.8, Math.PI, 0);
      ctx.lineTo(ax + 2.8, 70);
      ctx.lineTo(ax - 2.8, 70);
      ctx.closePath();
      ctx.fill();
    }

    // Cúpula de bronze e ouro
    ctx.fillStyle = '#8F5124';
    ctx.beginPath();
    ctx.arc(64, 48, 12, Math.PI, 0);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#E5C168';
    ctx.lineWidth = 1.3;
    ctx.stroke();

    // Estandarte cobre
    ctx.fillStyle = '#E5C168';
    ctx.beginPath();
    ctx.arc(64, 33, 3.0, 0, Math.PI * 2);
    ctx.fill();
  });

  // Porto antigo com molhe de pedra e farol aceso
  createCanvasTexture(scene, 'map_port', 64, 64, (ctx) => {
    ctx.fillStyle = 'rgba(12, 32, 48, 0.55)';
    ctx.beginPath();
    ctx.ellipse(32, 42, 22, 11, 0, 0, Math.PI * 2);
    ctx.fill();

    // Molhe em pedra
    ctx.fillStyle = '#C9B998';
    ctx.strokeStyle = '#5D482E';
    ctx.lineWidth = 1.5;
    drawRoundedRect(ctx, 14, 34, 36, 10, 4);
    ctx.fill();
    ctx.stroke();

    // Farol
    ctx.fillStyle = '#EFE5CF';
    ctx.beginPath();
    ctx.moveTo(21, 35);
    ctx.lineTo(24, 16);
    ctx.lineTo(31, 16);
    ctx.lineTo(34, 35);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Faixa vermelha do farol
    ctx.fillStyle = '#8B1E1E';
    ctx.fillRect(23, 23, 9, 4);

    // Chama dourada
    const fg = ctx.createRadialGradient(27.5, 13, 1, 27.5, 13, 9);
    fg.addColorStop(0, 'rgba(255, 240, 175, 1)');
    fg.addColorStop(0.5, 'rgba(240, 176, 56, 0.65)');
    fg.addColorStop(1, 'rgba(240, 140, 30, 0)');
    ctx.fillStyle = fg;
    ctx.beginPath();
    ctx.arc(27.5, 13, 9, 0, Math.PI * 2);
    ctx.fill();

    // Pequena vela atracada
    ctx.fillStyle = '#6E4B23';
    ctx.fillRect(38, 30, 12, 5);
    ctx.fillStyle = '#F7EFE0';
    ctx.beginPath();
    ctx.moveTo(43, 30);
    ctx.lineTo(43, 19);
    ctx.lineTo(50, 27);
    ctx.closePath();
    ctx.fill();
  });

  // Embarcações marítimas (Trirreme / Navio Mercante)
  const drawShip = (ctx: CanvasRenderingContext2D, sailColor: string, stripeColor: string) => {
    // Sombra na água
    ctx.fillStyle = 'rgba(6, 20, 32, 0.45)';
    ctx.beginPath();
    ctx.ellipse(32, 42, 22, 8, 0, 0, Math.PI * 2);
    ctx.fill();

    // Remos
    ctx.strokeStyle = '#6B4828';
    ctx.lineWidth = 1.4;
    for (let x = 18; x <= 44; x += 5) {
      ctx.beginPath();
      ctx.moveTo(x, 38);
      ctx.lineTo(x - 3, 47);
      ctx.stroke();
    }

    // Casco de madeira com esporão de bronze
    ctx.fillStyle = '#6B3E21';
    ctx.strokeStyle = '#2E180B';
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.moveTo(10, 35);
    ctx.quadraticCurveTo(32, 45, 55, 34);
    ctx.lineTo(50, 39);
    ctx.quadraticCurveTo(30, 48, 13, 39);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Mastro
    ctx.strokeStyle = '#4A2B15';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(31, 36);
    ctx.lineTo(31, 12);
    ctx.stroke();

    // Vela quadrada inflada
    ctx.fillStyle = sailColor;
    ctx.strokeStyle = '#4C3622';
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.moveTo(18, 16);
    ctx.lineTo(44, 16);
    ctx.quadraticCurveTo(49, 25, 43, 33);
    ctx.lineTo(19, 33);
    ctx.quadraticCurveTo(25, 25, 18, 16);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Faixa heráldica
    ctx.fillStyle = stripeColor;
    ctx.fillRect(21, 22, 22, 5);
  };

  createCanvasTexture(scene, 'ship_roman', 64, 64, (ctx) => drawShip(ctx, '#F2E5C6', '#8B1E1E'));
  createCanvasTexture(scene, 'ship_carthage', 64, 64, (ctx) => drawShip(ctx, '#EFE2C0', '#1F5B7A'));
  createCanvasTexture(scene, 'ship_gaul', 64, 64, (ctx) => drawShip(ctx, '#EBE0C3', '#3F6238'));
  createCanvasTexture(scene, 'ship_macedon', 64, 64, (ctx) => drawShip(ctx, '#EFE5CE', '#5A3E7A'));
  createCanvasTexture(scene, 'ship_egypt', 64, 64, (ctx) => drawShip(ctx, '#F5E7C4', '#B8862D'));
  createCanvasTexture(scene, 'ship_seleucid', 64, 64, (ctx) => drawShip(ctx, '#EFE0BE', '#8F5124'));

  // Bosques mediterrâneos detalhados (ciprestes, pinheiros, oliveiras, palmeiras)
  createCanvasTexture(scene, 'tree_cypress_cluster', 64, 64, (ctx) => {
    const items = [
      [20, 46, 6, 20],
      [34, 48, 7, 24],
      [46, 46, 5.5, 18],
      [28, 52, 5, 16],
    ];
    for (const [x, by, rx, h] of items) {
      ctx.fillStyle = 'rgba(18, 22, 12, 0.36)';
      ctx.beginPath();
      ctx.ellipse(x + 6, by + 2, rx * 1.4, 4, 0.25, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#4A3420';
      ctx.fillRect(x - 1.5, by - 4, 3, 5);
      const g = ctx.createLinearGradient(x - rx, by - h, x + rx, by);
      g.addColorStop(0, '#5E7C38');
      g.addColorStop(0.5, '#385222');
      g.addColorStop(1, '#203114');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.ellipse(x, by - h * 0.55, rx, h * 0.52, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  });

  createCanvasTexture(scene, 'tree_pine_cluster', 64, 64, (ctx) => {
    const items = [
      [20, 44, 11],
      [42, 46, 12],
      [31, 36, 13],
    ];
    for (const [x, y, r] of items) {
      ctx.fillStyle = 'rgba(14, 20, 10, 0.38)';
      ctx.beginPath();
      ctx.ellipse(x + 5, y + 6, r * 0.95, r * 0.52, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#253D1E';
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#3C5C2E';
      ctx.beginPath();
      ctx.arc(x - r * 0.22, y - r * 0.24, r * 0.68, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#56783F';
      ctx.beginPath();
      ctx.arc(x - r * 0.35, y - r * 0.35, r * 0.32, 0, Math.PI * 2);
      ctx.fill();
    }
  });

  createCanvasTexture(scene, 'tree_olive_cluster', 64, 64, (ctx) => {
    const items = [
      [21, 46, 10],
      [42, 45, 10.5],
      [32, 34, 11],
    ];
    for (const [x, y, r] of items) {
      ctx.fillStyle = 'rgba(20, 22, 14, 0.34)';
      ctx.beginPath();
      ctx.ellipse(x + 5, y + 6, r, r * 0.48, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#566439';
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#758551';
      ctx.beginPath();
      ctx.arc(x - r * 0.22, y - r * 0.22, r * 0.72, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#9BA874';
      ctx.beginPath();
      ctx.arc(x - r * 0.35, y - r * 0.32, r * 0.35, 0, Math.PI * 2);
      ctx.fill();
    }
  });

  createCanvasTexture(scene, 'tree_palm_cluster', 64, 64, (ctx) => {
    const palms = [
      { bx: 24, by: 52, tx: 19, ty: 28, scale: 0.9 },
      { bx: 42, by: 50, tx: 46, ty: 24, scale: 1.0 },
      { bx: 32, by: 54, tx: 33, ty: 33, scale: 0.78 },
    ];
    for (const p of palms) {
      // Sombra no chão árido
      ctx.fillStyle = 'rgba(32, 22, 12, 0.28)';
      ctx.beginPath();
      ctx.ellipse(p.bx + 6, p.by + 1, 9 * p.scale, 3.5 * p.scale, 0.15, 0, Math.PI * 2);
      ctx.fill();
      // Tronco curvo
      ctx.strokeStyle = '#6E4C2C';
      ctx.lineWidth = 3.2 * p.scale;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(p.bx, p.by);
      ctx.quadraticCurveTo((p.bx + p.tx) / 2 + 2, (p.by + p.ty) / 2, p.tx, p.ty);
      ctx.stroke();
      // Folhas
      const angles = [-2.5, -1.9, -1.2, -0.5, 0.1, 0.7];
      for (let i = 0; i < angles.length; i++) {
        const a = angles[i];
        const len = 12 * p.scale;
        ctx.strokeStyle = i % 2 === 0 ? '#3E6E2F' : '#58893D';
        ctx.lineWidth = 2.6 * p.scale;
        ctx.beginPath();
        ctx.moveTo(p.tx, p.ty);
        ctx.quadraticCurveTo(
          p.tx + Math.cos(a) * len * 0.65,
          p.ty + Math.sin(a) * len * 0.65 - 3,
          p.tx + Math.cos(a) * len,
          p.ty + Math.sin(a) * len + 4,
        );
        ctx.stroke();
      }
    }
  });
}
