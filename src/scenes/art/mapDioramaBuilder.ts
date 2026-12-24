import Phaser from 'phaser';
import {
  BACKDROP_LAND,
  DECORATIVE_ISLANDS,
  MAP_LABELS,
  RIVERS_DATA,
  TERRITORY_BY_ID,
  TERRITORY_DEFS,
  TRADE_ROUTES,
  WORLD_HEIGHT,
  WORLD_WIDTH,
} from '@/core/dataRegistry';
import type { TerritoryDefinition, Vec2 } from '@/core/types';

export const MAP_DIORAMA_KEY = 'map_diorama_base';

const BIOME_TEXTURE_BY_KEY: Record<string, string> = {
  mediterranean: 'tex_land_mediterranean',
  forest: 'tex_land_forest_north',
  arid: 'tex_land_arid_africa',
};

/**
 * Retorna todos os polígonos geográficos exatos de um território (península/continente + ilhas).
 * Sem jitter procedural: preserva as costas reais da Natural Earth 50m.
 */
export function getTerritoryPolygons(def: TerritoryDefinition): Vec2[][] {
  return [def.polygon, ...(def.extraPolygons ?? [])];
}

function tracePoly(ctx: CanvasRenderingContext2D, poly: Vec2[], dx = 0, dy = 0): void {
  if (poly.length === 0) return;
  ctx.beginPath();
  ctx.moveTo(poly[0].x + dx, poly[0].y + dy);
  for (let i = 1; i < poly.length; i++) {
    ctx.lineTo(poly[i].x + dx, poly[i].y + dy);
  }
  ctx.closePath();
}

function drawCompassRose(ctx: CanvasRenderingContext2D, cx: number, cy: number): void {
  ctx.save();
  ctx.translate(cx, cy);

  ctx.strokeStyle = 'rgba(226, 192, 94, 0.5)';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.arc(0, 0, 74, 0, Math.PI * 2);
  ctx.stroke();
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.arc(0, 0, 62, 0, Math.PI * 2);
  ctx.stroke();

  for (let i = 0; i < 32; i++) {
    const a = (i * Math.PI) / 16;
    const r0 = i % 4 === 0 ? 55 : 62;
    ctx.beginPath();
    ctx.moveTo(Math.cos(a) * r0, Math.sin(a) * r0);
    ctx.lineTo(Math.cos(a) * 74, Math.sin(a) * 74);
    ctx.stroke();
  }

  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4;
    const len = i % 2 === 0 ? 90 : 56;
    const side = i % 2 === 0 ? 13 : 8;
    const ax = Math.cos(a);
    const ay = Math.sin(a);
    const px = -ay;
    const py = ax;

    ctx.fillStyle = 'rgba(231, 201, 110, 0.78)';
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(ax * len, ay * len);
    ctx.lineTo(px * side, py * side);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = 'rgba(92, 62, 26, 0.72)';
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(ax * len, ay * len);
    ctx.lineTo(-px * side, -py * side);
    ctx.closePath();
    ctx.fill();
  }

  ctx.fillStyle = '#E7C96E';
  ctx.font = 'bold 21px Cinzel, Georgia, serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('N', 0, -108);
  ctx.font = 'bold 14px Cinzel, Georgia, serif';
  ctx.fillStyle = 'rgba(231, 201, 110, 0.76)';
  ctx.fillText('S', 0, 104);
  ctx.fillText('L', 104, 0);
  ctx.fillText('O', -104, 0);
  ctx.restore();
}

function drawMountainRange(ctx: CanvasRenderingContext2D, mx: number, my: number, scale: number): void {
  const peaks = [
    { dx: -17 * scale, dy: 5 * scale, h: 28 * scale, w: 24 * scale },
    { dx: 17 * scale, dy: 7 * scale, h: 25 * scale, w: 22 * scale },
    { dx: 0, dy: 0, h: 39 * scale, w: 31 * scale },
  ];

  for (const p of peaks) {
    const x = mx + p.dx;
    const y = my + p.dy;
    const baseY = y + p.h * 0.42;
    const topY = y - p.h * 0.65;

    // Sombra projetada para sudeste
    ctx.fillStyle = 'rgba(24, 18, 12, 0.34)';
    ctx.beginPath();
    ctx.moveTo(x, topY);
    ctx.lineTo(x + p.w * 1.4, baseY + 5 * scale);
    ctx.lineTo(x + p.w * 0.1, baseY + 2 * scale);
    ctx.closePath();
    ctx.fill();

    // Face sombreada (leste)
    const shade = ctx.createLinearGradient(x, topY, x + p.w, baseY);
    shade.addColorStop(0, '#6B5A49');
    shade.addColorStop(1, '#3E3125');
    ctx.fillStyle = shade;
    ctx.beginPath();
    ctx.moveTo(x, topY);
    ctx.lineTo(x + p.w, baseY);
    ctx.lineTo(x + p.w * 0.08, baseY + 2 * scale);
    ctx.closePath();
    ctx.fill();

    // Face iluminada (noroeste)
    const sun = ctx.createLinearGradient(x - p.w, baseY, x, topY);
    sun.addColorStop(0, '#968067');
    sun.addColorStop(0.65, '#C4AF92');
    sun.addColorStop(1, '#EFE6D5');
    ctx.fillStyle = sun;
    ctx.beginPath();
    ctx.moveTo(x, topY);
    ctx.lineTo(x - p.w, baseY);
    ctx.lineTo(x + p.w * 0.08, baseY + 2 * scale);
    ctx.closePath();
    ctx.fill();

    // Neve nos cumes altos
    if (p.h > 29 * scale) {
      ctx.fillStyle = 'rgba(247, 243, 232, 0.85)';
      ctx.beginPath();
      ctx.moveTo(x, topY);
      ctx.lineTo(x - p.w * 0.28, topY + p.h * 0.32);
      ctx.lineTo(x - p.w * 0.05, topY + p.h * 0.27);
      ctx.lineTo(x + p.w * 0.14, topY + p.h * 0.35);
      ctx.lineTo(x + p.w * 0.26, topY + p.h * 0.28);
      ctx.closePath();
      ctx.fill();
    }
  }
}

function getTextureSource(scene: Phaser.Scene, key: string): CanvasImageSource | null {
  if (!scene.textures.exists(key)) return null;
  const img = scene.textures.get(key).getSourceImage() as CanvasImageSource;
  return img ?? null;
}

function tracePolyline(ctx: CanvasRenderingContext2D, pts: Vec2[]): void {
  if (pts.length < 2) return;
  ctx.beginPath();
  ctx.moveTo(pts[0].x, pts[0].y);
  for (let i = 1; i < pts.length - 1; i++) {
    const xc = (pts[i].x + pts[i + 1].x) / 2;
    const yc = (pts[i].y + pts[i + 1].y) / 2;
    ctx.quadraticCurveTo(pts[i].x, pts[i].y, xc, yc);
  }
  ctx.lineTo(pts[pts.length - 1].x, pts[pts.length - 1].y);
}

const mirroredTileCache = new WeakMap<CanvasImageSource, HTMLCanvasElement>();

function getMirroredTile(src: CanvasImageSource): HTMLCanvasElement | null {
  const cached = mirroredTileCache.get(src);
  if (cached) return cached;
  const rawW = (src as HTMLImageElement).naturalWidth || (src as HTMLCanvasElement).width || 0;
  const rawH = (src as HTMLImageElement).naturalHeight || (src as HTMLCanvasElement).height || 0;
  if (rawW <= 0 || rawH <= 0) return null;

  const tw = Math.min(rawW, 1024);
  const th = Math.min(rawH, 1024);
  const canvas = document.createElement('canvas');
  canvas.width = tw * 2;
  canvas.height = th * 2;
  const c = canvas.getContext('2d');
  if (!c) return null;

  // Quadrante superior-esquerdo (normal)
  c.drawImage(src, 0, 0, tw, th);
  // Superior-direito (espelhado horizontal)
  c.save();
  c.translate(tw * 2, 0);
  c.scale(-1, 1);
  c.drawImage(src, 0, 0, tw, th);
  c.restore();
  // Inferior-esquerdo (espelhado vertical)
  c.save();
  c.translate(0, th * 2);
  c.scale(1, -1);
  c.drawImage(src, 0, 0, tw, th);
  c.restore();
  // Inferior-direito (espelhado ambos os eixos)
  c.save();
  c.translate(tw * 2, th * 2);
  c.scale(-1, -1);
  c.drawImage(src, 0, 0, tw, th);
  c.restore();

  mirroredTileCache.set(src, canvas);
  return canvas;
}

function fillTiledTexture(
  ctx: CanvasRenderingContext2D,
  src: CanvasImageSource | null,
  fallbackColor: string,
): void {
  if (src) {
    const mirrored = getMirroredTile(src);
    const pattern = ctx.createPattern(mirrored ?? src, 'repeat');
    if (pattern) {
      ctx.fillStyle = pattern;
      ctx.fillRect(0, 0, WORLD_WIDTH, WORLD_HEIGHT);
      return;
    }
    ctx.drawImage(src, 0, 0, WORLD_WIDTH, WORLD_HEIGHT);
    return;
  }
  ctx.fillStyle = fallbackColor;
  ctx.fillRect(0, 0, WORLD_WIDTH, WORLD_HEIGHT);
}

export function ensureMapDioramaTexture(scene: Phaser.Scene): void {
  if (scene.textures.exists(MAP_DIORAMA_KEY)) return;

  const tex = scene.textures.createCanvas(MAP_DIORAMA_KEY, WORLD_WIDTH, WORLD_HEIGHT);
  if (!tex) return;
  const ctx = tex.getContext();

  // 1. Oceano / Mar Mediterrâneo pintado à mão (ladrilhado espelhado sem emendas)
  const oceanImg = getTextureSource(scene, 'tex_ocean_mediterranean');
  fillTiledTexture(ctx, oceanImg, '#133752');

  // Vinheta batimétrica e brilho solar no mar central
  const seaGlow = ctx.createRadialGradient(1540, 1180, 100, 1540, 1180, 1380);
  seaGlow.addColorStop(0, 'rgba(66, 146, 184, 0.25)');
  seaGlow.addColorStop(0.65, 'rgba(20, 62, 92, 0.08)');
  seaGlow.addColorStop(1, 'rgba(7, 20, 32, 0.50)');
  ctx.fillStyle = seaGlow;
  ctx.fillRect(0, 0, WORLD_WIDTH, WORLD_HEIGHT);

  // Linhas náuticas douradas discretas (portulano)
  ctx.strokeStyle = 'rgba(216, 180, 75, 0.09)';
  ctx.lineWidth = 1;
  for (let x = 220; x < WORLD_WIDTH; x += 320) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, WORLD_HEIGHT);
    ctx.stroke();
  }
  for (let y = 180; y < WORLD_HEIGHT; y += 260) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(WORLD_WIDTH, y);
    ctx.stroke();
  }

  // Coletar toda a massa de terra (continentes envoltórios + 14 regiões + ilhas)
  const allLandPolys: Vec2[][] = [
    ...BACKDROP_LAND.map((b) => b.points),
    ...TERRITORY_DEFS.flatMap((d) => getTerritoryPolygons(d)),
    ...DECORATIVE_ISLANDS,
  ];

  // 2. Águas rasas turquesa e espuma costeira SOMENTE no litoral externo (antes de preencher a terra!)
  ctx.save();
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  for (const poly of allLandPolys) {
    tracePoly(ctx, poly);
    ctx.strokeStyle = 'rgba(54, 146, 168, 0.30)';
    ctx.lineWidth = 28;
    ctx.stroke();
  }
  for (const poly of allLandPolys) {
    tracePoly(ctx, poly);
    ctx.strokeStyle = 'rgba(98, 192, 202, 0.25)';
    ctx.lineWidth = 14;
    ctx.stroke();
  }
  for (const poly of allLandPolys) {
    tracePoly(ctx, poly);
    ctx.strokeStyle = 'rgba(232, 242, 236, 0.30)';
    ctx.lineWidth = 4;
    ctx.stroke();
  }
  ctx.restore();

  // 3. Sombra projetada 2.5D profunda e falésia costeira sob toda a massa terrestre
  for (const poly of allLandPolys) {
    tracePoly(ctx, poly, 9, 12);
    ctx.fillStyle = 'rgba(5, 16, 26, 0.50)';
    ctx.fill();
  }
  for (const poly of allLandPolys) {
    tracePoly(ctx, poly, 3, 5);
    ctx.fillStyle = '#4B3C2B';
    ctx.fill();
  }

  // 4. Continentes envoltórios (Terra Incognita: Caledônia, Hibérnia, Escandinávia, Sarmácia, Arábia, Saara)
  const aridSrc = getTextureSource(scene, 'tex_land_arid_africa');
  const northSrc = getTextureSource(scene, 'tex_land_forest_north');
  for (const land of BACKDROP_LAND) {
    ctx.save();
    tracePoly(ctx, land.points);
    ctx.clip();
    fillTiledTexture(
      ctx,
      land.tone === 'desert' ? aridSrc : northSrc,
      land.tone === 'desert' ? '#B99C72' : '#6A7158',
    );
    // Véu cartográfico sépia para diferenciar regiões externas das 14 jogáveis
    ctx.fillStyle =
      land.tone === 'desert'
        ? 'rgba(138, 110, 74, 0.42)'
        : 'rgba(66, 62, 50, 0.50)';
    ctx.fillRect(0, 0, WORLD_WIDTH, WORLD_HEIGHT);

    // Hachura cartográfica diagonal sutil
    ctx.strokeStyle = 'rgba(34, 24, 14, 0.08)';
    ctx.lineWidth = 1;
    for (let hx = -WORLD_HEIGHT; hx < WORLD_WIDTH; hx += 28) {
      ctx.beginPath();
      ctx.moveTo(hx, 0);
      ctx.lineTo(hx + WORLD_HEIGHT, WORLD_HEIGHT);
      ctx.stroke();
    }
    ctx.restore();

    ctx.strokeStyle = 'rgba(62, 48, 32, 0.58)';
    ctx.lineWidth = 1.4;
    tracePoly(ctx, land.points);
    ctx.stroke();
  }

  // 5. As 14 regiões históricas jogáveis com texturas HD de bioma sem esticar
  for (const def of TERRITORY_DEFS) {
    const polys = getTerritoryPolygons(def);
    const texKey = BIOME_TEXTURE_BY_KEY[def.biome ?? 'mediterranean'] ?? 'tex_land_mediterranean';
    const src = getTextureSource(scene, texKey);
    for (const poly of polys) {
      ctx.save();
      tracePoly(ctx, poly);
      ctx.clip();
      fillTiledTexture(ctx, src, '#9F9066');
      // Hillshading suave quente do noroeste para o sudeste
      const hs = ctx.createLinearGradient(
        def.center.x - 280,
        def.center.y - 240,
        def.center.x + 280,
        def.center.y + 260,
      );
      hs.addColorStop(0, 'rgba(255, 242, 200, 0.14)');
      hs.addColorStop(0.55, 'rgba(0, 0, 0, 0)');
      hs.addColorStop(1, 'rgba(30, 20, 12, 0.22)');
      ctx.fillStyle = hs;
      ctx.fillRect(0, 0, WORLD_WIDTH, WORLD_HEIGHT);
      ctx.restore();
    }
  }

  // 6. Vales férteis aluviais (Nilo, Delta, Tigre e Eufrates) sobre o deserto
  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  for (const river of RIVERS_DATA) {
    if (!river.fertile || river.points.length < 2) continue;
    tracePolyline(ctx, river.points);
    ctx.strokeStyle = 'rgba(72, 114, 52, 0.36)';
    ctx.lineWidth = 34;
    ctx.stroke();
    ctx.strokeStyle = 'rgba(92, 138, 60, 0.30)';
    ctx.lineWidth = 18;
    ctx.stroke();
  }
  ctx.restore();

  // 7. Rios históricos reais da Natural Earth 50m + Rio Tibre
  for (const river of RIVERS_DATA) {
    if (river.points.length < 2) continue;
    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    tracePolyline(ctx, river.points);
    ctx.strokeStyle = 'rgba(48, 72, 38, 0.34)';
    ctx.lineWidth = 10;
    ctx.stroke();
    tracePolyline(ctx, river.points);
    ctx.strokeStyle = 'rgba(22, 66, 94, 0.80)';
    ctx.lineWidth = 5.5;
    ctx.stroke();
    tracePolyline(ctx, river.points);
    ctx.strokeStyle = 'rgba(116, 186, 224, 0.85)';
    ctx.lineWidth = 2.4;
    ctx.stroke();
    ctx.restore();
  }

  // 8. Estradas romanas pavimentadas e rotas marítimas seguindo waypoints exatos
  for (const route of TRADE_ROUTES) {
    const a = TERRITORY_BY_ID[route.from];
    const b = TERRITORY_BY_ID[route.to];
    if (!a || !b) continue;
    const pts =
      route.points && route.points.length >= 2
        ? route.points
        : [
            route.type === 'sea' && a.portPos ? a.portPos : a.cityPos,
            route.type === 'sea' && b.portPos ? b.portPos : b.cityPos,
          ];

    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    tracePolyline(ctx, pts);
    if (route.type === 'land') {
      ctx.strokeStyle = 'rgba(46, 32, 18, 0.56)';
      ctx.lineWidth = 6.8;
      ctx.stroke();
      ctx.strokeStyle = '#D5BF91';
      ctx.lineWidth = 3.2;
      ctx.stroke();
      ctx.setLineDash([4, 6]);
      ctx.strokeStyle = 'rgba(248, 238, 212, 0.72)';
      ctx.lineWidth = 2.0;
      ctx.stroke();
    } else {
      ctx.setLineDash([6, 9]);
      ctx.strokeStyle = 'rgba(231, 201, 110, 0.40)';
      ctx.lineWidth = 2.1;
      ctx.stroke();
    }
    ctx.restore();
  }

  // 9. Cordilheiras 2.5D multi-picos (Alpes, Apeninos, Pireneus, Atlas, Cárpatos, Balcãs, Tauro, Zagros)
  const sortedMountains = TERRITORY_DEFS.flatMap((d) => d.mountains).sort((a, b) => a.y - b.y);
  for (const m of sortedMountains) {
    drawMountainRange(ctx, m.x, m.y, m.scale * 0.9);
  }

  // 10. Inscrições cartográficas clássicas nos mares e terras externas
  for (const lbl of MAP_LABELS) {
    ctx.save();
    const fsize = lbl.size ?? (lbl.kind === 'sea' ? 18 : 16);
    ctx.font = `${lbl.kind === 'sea' ? 'italic ' : 'bold '}${fsize}px Cinzel, Georgia, serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    if (lbl.kind === 'sea') {
      ctx.fillStyle = 'rgba(10, 24, 38, 0.48)';
      ctx.fillText(lbl.text, lbl.x + 1.5, lbl.y + 1.5);
      ctx.fillStyle = 'rgba(231, 206, 134, 0.56)';
      ctx.fillText(lbl.text, lbl.x, lbl.y);
    } else {
      ctx.fillStyle = 'rgba(246, 232, 198, 0.25)';
      ctx.fillText(lbl.text, lbl.x + 1, lbl.y + 1);
      ctx.fillStyle = 'rgba(44, 32, 20, 0.62)';
      ctx.fillText(lbl.text, lbl.x, lbl.y);
    }
    ctx.restore();
  }

  // Rosa dos ventos no Oceano Atlântico (canto inferior esquerdo)
  drawCompassRose(ctx, 185, 1740);

  // Moldura cartográfica dupla dourada nas bordas do mundo
  ctx.strokeStyle = 'rgba(216, 180, 75, 0.34)';
  ctx.lineWidth = 4;
  ctx.strokeRect(10, 10, WORLD_WIDTH - 20, WORLD_HEIGHT - 20);
  ctx.strokeStyle = 'rgba(216, 180, 75, 0.16)';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(20, 20, WORLD_WIDTH - 40, WORLD_HEIGHT - 40);

  tex.refresh();
}
