import Phaser from 'phaser';
import {
  DECORATIVE_ISLANDS,
  RIVERS_DATA,
  TERRITORY_BY_ID,
  TERRITORY_DEFS,
  TRADE_ROUTES,
  WORLD_HEIGHT,
  WORLD_WIDTH,
} from '@/core/dataRegistry';
import type { Vec2 } from '@/core/types';

export const MAP_DIORAMA_KEY = 'map_diorama_base';

const BIOME_BY_TERRITORY: Record<string, string> = {
  roma: 'tex_land_mediterranean',
  campania: 'tex_land_mediterranean',
  sicilia: 'tex_land_mediterranean',
  cisalpina: 'tex_land_forest_north',
  galia: 'tex_land_forest_north',
  germania: 'tex_land_forest_north',
  cartago: 'tex_land_arid_africa',
  hispania: 'tex_land_arid_africa',
};

function hash2D(x: number, y: number, salt: number): number {
  let n = Math.imul(Math.round(x) * 374761393 + Math.round(y) * 668265263 + salt * 1442695041, 1274126177);
  n = (n ^ (n >>> 13)) * 1274126177;
  return ((n ^ (n >>> 16)) >>> 0) / 4294967295;
}

/**
 * Subdivide arestas usando chave canônica ordenada para que fronteiras compartilhadas
 * entre dois territórios tenham exatamente os mesmos pontos (zero frestas).
 */
function subdivideEdge(a: Vec2, b: Vec2, seedOffset = 0, jitterScale = 14): Vec2[] {
  const dist = Math.hypot(b.x - a.x, b.y - a.y);
  const steps = Math.max(3, Math.min(8, Math.round(dist / 42)));

  const forward = a.x < b.x || (a.x === b.x && a.y <= b.y);
  const p0 = forward ? a : b;
  const p1 = forward ? b : a;
  const dx = p1.x - p0.x;
  const dy = p1.y - p0.y;
  const len = Math.max(1, Math.hypot(dx, dy));
  const nx = -dy / len;
  const ny = dx / len;

  const interior: Vec2[] = [];
  for (let i = 1; i < steps; i++) {
    const t = i / steps;
    const bx = p0.x + dx * t;
    const by = p0.y + dy * t;
    const env = Math.sin(t * Math.PI);
    const wave =
      (hash2D(p0.x + i * 17, p0.y + p1.x, 11 + seedOffset) - 0.5) * 1.8 * jitterScale +
      Math.sin(t * Math.PI * 2 + seedOffset) * jitterScale * 0.28;
    interior.push({
      x: bx + nx * wave * env,
      y: by + ny * wave * env,
    });
  }

  if (!forward) interior.reverse();
  return [a, ...interior];
}

function buildOrganicLoop(raw: Vec2[], seedOffset = 0, jitterScale = 13): Vec2[] {
  const out: Vec2[] = [];
  for (let i = 0; i < raw.length; i++) {
    const a = raw[i];
    const b = raw[(i + 1) % raw.length];
    const seg = subdivideEdge(a, b, seedOffset, jitterScale);
    for (const p of seg) out.push(p);
  }
  return out;
}

let cachedPolygons: Record<string, Vec2[]> | null = null;
let cachedIslands: Vec2[][] | null = null;

export function getOrganicTerritoryPolygons(): Record<string, Vec2[]> {
  if (cachedPolygons) return cachedPolygons;
  cachedPolygons = {};
  for (const def of TERRITORY_DEFS) {
    cachedPolygons[def.id] = buildOrganicLoop(def.polygon, 0, 14);
  }
  return cachedPolygons;
}

export function getOrganicIslands(): Vec2[][] {
  if (cachedIslands) return cachedIslands;
  cachedIslands = DECORATIVE_ISLANDS.map((poly, idx) => buildOrganicLoop(poly, 50 + idx * 7, 7));
  return cachedIslands;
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

  ctx.strokeStyle = 'rgba(226, 192, 94, 0.45)';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.arc(0, 0, 68, 0, Math.PI * 2);
  ctx.stroke();
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.arc(0, 0, 56, 0, Math.PI * 2);
  ctx.stroke();

  // Marcas de grau
  for (let i = 0; i < 32; i++) {
    const a = (i * Math.PI) / 16;
    const r0 = i % 4 === 0 ? 50 : 56;
    ctx.beginPath();
    ctx.moveTo(Math.cos(a) * r0, Math.sin(a) * r0);
    ctx.lineTo(Math.cos(a) * 68, Math.sin(a) * 68);
    ctx.stroke();
  }

  // Pontas bicolores
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4;
    const len = i % 2 === 0 ? 84 : 52;
    const side = i % 2 === 0 ? 12 : 8;
    const ax = Math.cos(a);
    const ay = Math.sin(a);
    const px = -ay;
    const py = ax;

    ctx.fillStyle = 'rgba(231, 201, 110, 0.72)';
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(ax * len, ay * len);
    ctx.lineTo(px * side, py * side);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = 'rgba(92, 62, 26, 0.68)';
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(ax * len, ay * len);
    ctx.lineTo(-px * side, -py * side);
    ctx.closePath();
    ctx.fill();
  }

  ctx.fillStyle = '#E7C96E';
  ctx.font = 'bold 20px Cinzel, Georgia, serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('N', 0, -100);
  ctx.font = 'bold 13px Cinzel, Georgia, serif';
  ctx.fillStyle = 'rgba(231, 201, 110, 0.72)';
  ctx.fillText('S', 0, 96);
  ctx.fillText('L', 96, 0);
  ctx.fillText('O', -96, 0);
  ctx.restore();
}

function drawMountainRange(ctx: CanvasRenderingContext2D, mx: number, my: number, scale: number): void {
  const peaks = [
    { dx: -18 * scale, dy: 6 * scale, h: 30 * scale, w: 26 * scale },
    { dx: 18 * scale, dy: 8 * scale, h: 27 * scale, w: 24 * scale },
    { dx: 0, dy: 0, h: 42 * scale, w: 34 * scale },
  ];

  for (const p of peaks) {
    const x = mx + p.dx;
    const y = my + p.dy;
    const baseY = y + p.h * 0.42;
    const topY = y - p.h * 0.65;

    // Sombra longa projetada para sudeste
    ctx.fillStyle = 'rgba(24, 18, 12, 0.34)';
    ctx.beginPath();
    ctx.moveTo(x, topY);
    ctx.lineTo(x + p.w * 1.45, baseY + 6 * scale);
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

    // Face iluminada pelo sol do noroeste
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
    if (p.h > 30 * scale) {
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

export function ensureMapDioramaTexture(scene: Phaser.Scene): void {
  if (scene.textures.exists(MAP_DIORAMA_KEY)) return;

  const tex = scene.textures.createCanvas(MAP_DIORAMA_KEY, WORLD_WIDTH, WORLD_HEIGHT);
  if (!tex) return;
  const ctx = tex.getContext();

  const polygons = getOrganicTerritoryPolygons();
  const islands = getOrganicIslands();

  // 1. Mar Mediterrâneo pintado à mão
  const oceanImg = getTextureSource(scene, 'tex_ocean_mediterranean');
  if (oceanImg) {
    ctx.drawImage(oceanImg, 0, 0, WORLD_WIDTH, WORLD_HEIGHT);
  } else {
    const seaGrad = ctx.createLinearGradient(0, 0, 0, WORLD_HEIGHT);
    seaGrad.addColorStop(0, '#163D5A');
    seaGrad.addColorStop(1, '#0E283D');
    ctx.fillStyle = seaGrad;
    ctx.fillRect(0, 0, WORLD_WIDTH, WORLD_HEIGHT);
  }

  // Vinheta batimétrica sutil e brilho solar no mar central
  const seaGlow = ctx.createRadialGradient(1120, 860, 80, 1120, 860, 960);
  seaGlow.addColorStop(0, 'rgba(62, 138, 174, 0.24)');
  seaGlow.addColorStop(0.65, 'rgba(20, 62, 92, 0.08)');
  seaGlow.addColorStop(1, 'rgba(7, 20, 32, 0.48)');
  ctx.fillStyle = seaGlow;
  ctx.fillRect(0, 0, WORLD_WIDTH, WORLD_HEIGHT);

  // Linhas náuticas douradas discretas (portulano)
  ctx.strokeStyle = 'rgba(216, 180, 75, 0.11)';
  ctx.lineWidth = 1;
  for (let x = 220; x < WORLD_WIDTH; x += 280) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, WORLD_HEIGHT);
    ctx.stroke();
  }
  for (let y = 180; y < WORLD_HEIGHT; y += 240) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(WORLD_WIDTH, y);
    ctx.stroke();
  }

  drawCompassRose(ctx, 320, 1140);

  // 2. Águas rasas turquesa e espuma costeira ao redor dos continentes e ilhas
  const allLand: Vec2[][] = [
    ...TERRITORY_DEFS.map((d) => polygons[d.id]),
    ...islands,
  ];
  for (const poly of allLand) {
    ctx.save();
    tracePoly(ctx, poly);
    ctx.lineJoin = 'round';
    ctx.strokeStyle = 'rgba(56, 148, 168, 0.34)';
    ctx.lineWidth = 34;
    ctx.stroke();
    ctx.strokeStyle = 'rgba(96, 188, 198, 0.28)';
    ctx.lineWidth = 18;
    ctx.stroke();
    ctx.strokeStyle = 'rgba(232, 240, 232, 0.32)';
    ctx.lineWidth = 5;
    ctx.stroke();
    ctx.restore();
  }

  // 3. Sombra 2.5D profunda e falésia/bevel de maquete
  for (const poly of allLand) {
    ctx.save();
    tracePoly(ctx, poly, 12, 16);
    ctx.fillStyle = 'rgba(5, 16, 26, 0.56)';
    ctx.fill();
    tracePoly(ctx, poly, 5, 9);
    ctx.fillStyle = '#4B3C2B';
    ctx.fill();
    tracePoly(ctx, poly, 2, 4);
    ctx.fillStyle = '#735E45';
    ctx.fill();
    ctx.restore();
  }

  // 4. Recorte das texturas pintadas reais por bioma
  for (const def of TERRITORY_DEFS) {
    const poly = polygons[def.id];
    const texKey = BIOME_BY_TERRITORY[def.id] ?? 'tex_land_mediterranean';
    const src = getTextureSource(scene, texKey);
    ctx.save();
    tracePoly(ctx, poly);
    ctx.clip();
    if (src) {
      ctx.drawImage(src, 0, 0, WORLD_WIDTH, WORLD_HEIGHT);
    } else {
      ctx.fillStyle = '#9F9066';
      ctx.fillRect(0, 0, WORLD_WIDTH, WORLD_HEIGHT);
    }
    // Leve hillshading quente do noroeste -> sudeste
    const hs = ctx.createLinearGradient(def.center.x - 240, def.center.y - 200, def.center.x + 260, def.center.y + 220);
    hs.addColorStop(0, 'rgba(255, 242, 200, 0.14)');
    hs.addColorStop(0.55, 'rgba(0, 0, 0, 0)');
    hs.addColorStop(1, 'rgba(30, 20, 12, 0.22)');
    ctx.fillStyle = hs;
    ctx.fillRect(0, 0, WORLD_WIDTH, WORLD_HEIGHT);
    ctx.restore();
  }

  // Ilhas decorativas com textura mediterrânea
  const medSrc = getTextureSource(scene, 'tex_land_mediterranean');
  for (const poly of islands) {
    ctx.save();
    tracePoly(ctx, poly);
    ctx.clip();
    if (medSrc) {
      ctx.drawImage(medSrc, 0, 0, WORLD_WIDTH, WORLD_HEIGHT);
    } else {
      ctx.fillStyle = '#9B8E68';
      ctx.fillRect(0, 0, WORLD_WIDTH, WORLD_HEIGHT);
    }
    ctx.restore();
    ctx.strokeStyle = 'rgba(72, 54, 34, 0.8)';
    ctx.lineWidth = 2;
    tracePoly(ctx, poly);
    ctx.stroke();
  }

  // 5. Rios orgânicos em curvas suaves (estendidos até a costa mais próxima)
  for (const river of RIVERS_DATA) {
    if (river.length < 2) continue;
    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    const traceRiver = () => {
      ctx.beginPath();
      ctx.moveTo(river[0].x, river[0].y);
      for (let i = 1; i < river.length - 1; i++) {
        const xc = (river[i].x + river[i + 1].x) / 2;
        const yc = (river[i].y + river[i + 1].y) / 2;
        ctx.quadraticCurveTo(river[i].x, river[i].y, xc, yc);
      }
      ctx.lineTo(river[river.length - 1].x, river[river.length - 1].y);
    };

    // Margem úmida verde
    traceRiver();
    ctx.strokeStyle = 'rgba(54, 78, 42, 0.42)';
    ctx.lineWidth = 15;
    ctx.stroke();
    // Leito escuro
    traceRiver();
    ctx.strokeStyle = 'rgba(22, 66, 94, 0.82)';
    ctx.lineWidth = 9;
    ctx.stroke();
    // Brilho celeste da corrente
    traceRiver();
    ctx.strokeStyle = 'rgba(116, 186, 224, 0.85)';
    ctx.lineWidth = 3.6;
    ctx.stroke();
    ctx.restore();
  }

  // 6. Estradas romanas pavimentadas em curva com pedras individuais
  for (const route of TRADE_ROUTES) {
    const a = TERRITORY_BY_ID[route.from];
    const b = TERRITORY_BY_ID[route.to];
    if (!a || !b) continue;
    const p1 = route.type === 'sea' && a.portPos ? a.portPos : a.cityPos;
    const p2 = route.type === 'sea' && b.portPos ? b.portPos : b.cityPos;
    const mx = (p1.x + p2.x) / 2;
    const my = (p1.y + p2.y) / 2;
    const dx = p2.x - p1.x;
    const dy = p2.y - p1.y;
    const bend = route.type === 'sea' ? 0.14 : 0.08;
    const cpx = mx - dy * bend;
    const cpy = my + dx * bend;

    if (route.type === 'land') {
      ctx.save();
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(p1.x, p1.y);
      ctx.quadraticCurveTo(cpx, cpy, p2.x, p2.y);
      ctx.strokeStyle = 'rgba(54, 38, 22, 0.58)';
      ctx.lineWidth = 7.5;
      ctx.stroke();

      ctx.strokeStyle = '#D5BF91';
      ctx.lineWidth = 3.5;
      ctx.stroke();

      // Lajes de pedra espaçadas
      ctx.setLineDash([4, 6]);
      ctx.strokeStyle = 'rgba(248, 238, 212, 0.72)';
      ctx.lineWidth = 2.4;
      ctx.stroke();
      ctx.restore();
    } else {
      ctx.save();
      ctx.setLineDash([7, 9]);
      ctx.beginPath();
      ctx.moveTo(p1.x, p1.y);
      ctx.quadraticCurveTo(cpx, cpy, p2.x, p2.y);
      ctx.strokeStyle = 'rgba(231, 201, 110, 0.36)';
      ctx.lineWidth = 2.2;
      ctx.stroke();
      ctx.restore();
    }
  }

  // 7. Cordilheiras 2.5D multi-picos esculpidas
  const sortedMountains = TERRITORY_DEFS.flatMap((d) => d.mountains).sort((a, b) => a.y - b.y);
  for (const m of sortedMountains) {
    drawMountainRange(ctx, m.x, m.y, m.scale * 0.92);
  }

  // Moldura cartográfica discreta na borda do mundo
  ctx.strokeStyle = 'rgba(216, 180, 75, 0.25)';
  ctx.lineWidth = 4;
  ctx.strokeRect(10, 10, WORLD_WIDTH - 20, WORLD_HEIGHT - 20);

  tex.refresh();
}
