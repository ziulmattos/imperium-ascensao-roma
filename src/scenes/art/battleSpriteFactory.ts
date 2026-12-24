import Phaser from 'phaser';
import type { FactionId, UnitTypeId } from '@/core/types';

export const BATTLE_ATLAS_KEY = 'battle_sprites_atlas';

const FACTIONS: Array<{ id: FactionId; primary: string; secondary: string; shieldRim: string; tunic: string }> = [
  { id: 'rome', primary: '#961F1F', secondary: '#E2C05E', shieldRim: '#D8B44B', tunic: '#8E1D1D' },
  { id: 'carthage', primary: '#1E5B7B', secondary: '#E2C05E', shieldRim: '#D5B567', tunic: '#245873' },
  { id: 'gaul', primary: '#3A6234', secondary: '#D9BC7A', shieldRim: '#A58E5A', tunic: '#4A6E3E' },
  { id: 'macedon', primary: '#5A3E7A', secondary: '#E0C36A', shieldRim: '#D9B85B', tunic: '#4C3368' },
  { id: 'egypt', primary: '#B8862D', secondary: '#26658A', shieldRim: '#E2C46E', tunic: '#9B7023' },
  { id: 'seleucid', primary: '#8F5124', secondary: '#E5C168', shieldRim: '#D8B254', tunic: '#75411D' },
];

const UNIT_TYPES: UnitTypeId[] = [
  'legionarios',
  'infantaria_pesada',
  'infantaria_leve',
  'arqueiros',
  'cavalaria',
  'lanceiros',
  'auxiliares',
  'elefantes_guerra',
  'maquinas_cerco',
];

type PoseId = 'march0' | 'march1' | 'fight' | 'testudo' | 'fallen';

function drawSoldierFigure(
  ctx: CanvasRenderingContext2D,
  faction: (typeof FACTIONS)[number],
  unitType: UnitTypeId,
  pose: PoseId,
  w: number,
  h: number,
): void {
  const cx = w / 2;
  const footY = h - 7;

  if (pose === 'fallen') {
    ctx.fillStyle = 'rgba(18, 12, 8, 0.25)';
    ctx.beginPath();
    ctx.ellipse(cx, footY - 4, 13, 5, 0.2, 0, Math.PI * 2);
    ctx.fill();
    // Corpo caído
    ctx.fillStyle = faction.tunic;
    ctx.save();
    ctx.translate(cx - 2, footY - 6);
    ctx.rotate(-0.18);
    ctx.fillRect(-10, -4, 16, 7);
    ctx.fillStyle = '#C6B38E';
    ctx.beginPath();
    ctx.arc(8, -1, 3.2, 0, Math.PI * 2);
    ctx.fill();
    // Escudo tombado
    ctx.fillStyle = faction.primary;
    ctx.strokeStyle = faction.shieldRim;
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.ellipse(-4, 2, 7, 4.5, 0.35, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
    return;
  }

  // Sombra oval no chão
  const isEle = unitType === 'elefantes_guerra';
  const isCav = unitType === 'cavalaria';
  const isSiege = unitType === 'maquinas_cerco';
  ctx.fillStyle = 'rgba(16, 12, 8, 0.36)';
  ctx.beginPath();
  ctx.ellipse(cx, footY + 1, isEle ? 24 : isSiege ? 23 : isCav ? 18 : 10, isEle ? 9 : 5, 0, 0, Math.PI * 2);
  ctx.fill();

  const stride = pose === 'march0' ? -2.2 : pose === 'march1' ? 2.2 : 0;
  const lunge = pose === 'fight' ? 3 : 0;

  // === ELEFANTE DE GUERRA ===
  if (isEle) {
    // Pernas
    ctx.fillStyle = '#5D5852';
    ctx.fillRect(cx - 16, footY - 12, 7, 13 + (stride > 0 ? 1 : -1));
    ctx.fillRect(cx - 4, footY - 12, 7, 13 + (stride > 0 ? -1 : 1));
    ctx.fillRect(cx + 8, footY - 12, 7, 13 + (stride > 0 ? 1 : -1));
    // Corpo maciço
    const bg = ctx.createLinearGradient(cx, footY - 36, cx, footY - 8);
    bg.addColorStop(0, '#8A837A');
    bg.addColorStop(1, '#58534D');
    ctx.fillStyle = bg;
    ctx.beginPath();
    ctx.ellipse(cx - 2, footY - 22, 21, 14, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#332E28';
    ctx.lineWidth = 1.2;
    ctx.stroke();

    // Manta blindada da facção
    ctx.fillStyle = faction.primary;
    ctx.fillRect(cx - 14, footY - 31, 22, 16);
    ctx.strokeStyle = faction.secondary;
    ctx.lineWidth = 1.5;
    ctx.strokeRect(cx - 14, footY - 31, 22, 16);

    // Torre de madeira (howdah) com arqueiros
    ctx.fillStyle = '#754C24';
    ctx.fillRect(cx - 12, footY - 43, 18, 12);
    ctx.strokeStyle = '#3D2510';
    ctx.lineWidth = 1;
    ctx.strokeRect(cx - 12, footY - 43, 18, 12);
    ctx.fillStyle = '#C9B58C';
    ctx.beginPath();
    ctx.arc(cx - 3, footY - 46, 3, 0, Math.PI * 2);
    ctx.fill();

    // Cabeça, orelha e tromba
    ctx.fillStyle = '#767068';
    ctx.beginPath();
    ctx.ellipse(cx + 15, footY - 25, 9, 10, 0.15, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#605A52';
    ctx.beginPath();
    ctx.ellipse(cx + 9, footY - 25, 6, 8, -0.25, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#6E685F';
    ctx.lineWidth = 5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(cx + 21, footY - 22);
    ctx.quadraticCurveTo(cx + 28, footY - 12, cx + 23 + lunge, footY - 6);
    ctx.stroke();

    // Presas de marfim
    ctx.strokeStyle = '#F7F0DC';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(cx + 19, footY - 19);
    ctx.quadraticCurveTo(cx + 29, footY - 17, cx + 31, footY - 24);
    ctx.stroke();
    return;
  }

  // === MÁQUINA DE CERCO (BALISTA / CATAPULTA) ===
  if (isSiege) {
    // Plataforma e rodas
    ctx.fillStyle = '#5C3A1B';
    ctx.fillRect(cx - 19, footY - 14, 38, 8);
    ctx.strokeStyle = '#2B190A';
    ctx.lineWidth = 1.2;
    ctx.strokeRect(cx - 19, footY - 14, 38, 8);
    for (const wx of [cx - 13, cx + 13]) {
      ctx.fillStyle = '#3F2712';
      ctx.beginPath();
      ctx.arc(wx, footY - 6, 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#B89D6D';
      ctx.lineWidth = 1.2;
      ctx.stroke();
    }
    // Braço de torção / catapulta
    ctx.strokeStyle = '#7A4F26';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(cx - 6, footY - 14);
    ctx.lineTo(pose === 'fight' ? cx + 14 : cx + 6, footY - 36);
    ctx.stroke();
    // Arco frontal e corda
    ctx.strokeStyle = '#D5C092';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(cx + 8, footY - 30);
    ctx.lineTo(cx + 22, footY - 20);
    ctx.stroke();
    // Pedra carregada
    ctx.fillStyle = '#BFB5A2';
    ctx.beginPath();
    ctx.arc(pose === 'fight' ? cx + 14 : cx + 6, footY - 37, 4.5, 0, Math.PI * 2);
    ctx.fill();
    // Engenheiro operador
    ctx.fillStyle = faction.tunic;
    ctx.fillRect(cx - 16, footY - 28, 7, 13);
    ctx.fillStyle = '#D5BE95';
    ctx.beginPath();
    ctx.arc(cx - 12.5, footY - 31, 3.2, 0, Math.PI * 2);
    ctx.fill();
    return;
  }

  // === CAVALARIA ===
  if (isCav) {
    const horseColor = faction.id === 'gaul' ? '#5E422B' : '#734625';
    // Pernas do cavalo
    ctx.strokeStyle = '#3E2514';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(cx - 9, footY - 12);
    ctx.lineTo(cx - 11 + stride, footY + 1);
    ctx.moveTo(cx - 5, footY - 12);
    ctx.lineTo(cx - 4 - stride, footY + 1);
    ctx.moveTo(cx + 6, footY - 12);
    ctx.lineTo(cx + 9 - stride, footY + 1);
    ctx.moveTo(cx + 10, footY - 12);
    ctx.lineTo(cx + 13 + stride, footY + 1);
    ctx.stroke();

    // Corpo do cavalo
    ctx.fillStyle = horseColor;
    ctx.beginPath();
    ctx.ellipse(cx, footY - 15, 14, 7.5, -0.05, 0, Math.PI * 2);
    ctx.fill();
    // Pescoço e cabeça
    ctx.beginPath();
    ctx.moveTo(cx + 8, footY - 18);
    ctx.lineTo(cx + 16, footY - 28);
    ctx.lineTo(cx + 21, footY - 24);
    ctx.lineTo(cx + 13, footY - 13);
    ctx.closePath();
    ctx.fill();
    // Cauda
    ctx.strokeStyle = '#2B180C';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(cx - 13, footY - 16);
    ctx.quadraticCurveTo(cx - 21, footY - 14, cx - 19, footY - 6);
    ctx.stroke();

    // Capa esvoaçante do cavaleiro
    ctx.fillStyle = faction.primary;
    ctx.beginPath();
    ctx.moveTo(cx - 2, footY - 29);
    ctx.lineTo(cx - 15, footY - 22 - stride * 0.4);
    ctx.lineTo(cx - 10, footY - 17);
    ctx.closePath();
    ctx.fill();

    // Torso do cavaleiro
    ctx.fillStyle = faction.id === 'rome' ? '#C0AE90' : faction.primary;
    ctx.fillRect(cx - 4, footY - 30, 8, 12);
    // Cabeça e elmo com pluma
    ctx.fillStyle = '#C9B182';
    ctx.beginPath();
    ctx.arc(cx, footY - 33.5, 3.8, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = faction.primary;
    ctx.beginPath();
    ctx.ellipse(cx - 1, footY - 38.5, 5, 2.2, -0.2, 0, Math.PI * 2);
    ctx.fill();

    // Lança de cavalaria longa
    ctx.strokeStyle = '#5A3A1B';
    ctx.lineWidth = 1.7;
    ctx.beginPath();
    ctx.moveTo(cx - 8, footY - 24);
    ctx.lineTo(cx + 22 + lunge, footY - (pose === 'fight' ? 23 : 29));
    ctx.stroke();
    ctx.fillStyle = '#EAE4D8';
    ctx.beginPath();
    ctx.moveTo(cx + 22 + lunge, footY - (pose === 'fight' ? 23 : 29));
    ctx.lineTo(cx + 26 + lunge, footY - (pose === 'fight' ? 22 : 30));
    ctx.lineTo(cx + 20 + lunge, footY - (pose === 'fight' ? 20 : 27));
    ctx.closePath();
    ctx.fill();

    // Escudo lateral
    ctx.fillStyle = faction.primary;
    ctx.strokeStyle = faction.shieldRim;
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.ellipse(cx + 4, footY - 22, 4.5, 6.2, 0.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    return;
  }

  // === INFANTARIA (Legionários, Pesada, Leve, Lanceiros, Arqueiros, Auxiliares) ===
  // Pernas
  ctx.strokeStyle = '#3B2818';
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.moveTo(cx - 2.5, footY - 11);
  ctx.lineTo(cx - 3.5 + stride, footY + 0.5);
  ctx.moveTo(cx + 2.5, footY - 11);
  ctx.lineTo(cx + 3.5 - stride, footY + 0.5);
  ctx.stroke();

  // Capa traseira para tropas pesadas/legionários
  if (unitType === 'legionarios' || unitType === 'infantaria_pesada') {
    ctx.fillStyle = faction.id === 'rome' ? '#6D1414' : faction.primary;
    ctx.beginPath();
    ctx.moveTo(cx - 4, footY - 24);
    ctx.lineTo(cx - 10, footY - 11);
    ctx.lineTo(cx + 1, footY - 11);
    ctx.closePath();
    ctx.fill();
  }

  // Túnica e couraça
  ctx.fillStyle = faction.tunic;
  ctx.fillRect(cx - 5, footY - 24, 10, 14);
  if (unitType === 'legionarios' || unitType === 'infantaria_pesada' || unitType === 'lanceiros') {
    // Segmentata / cota de malha
    const armGrad = ctx.createLinearGradient(cx - 5, footY - 24, cx + 5, footY - 14);
    armGrad.addColorStop(0, faction.id === 'rome' ? '#C7C2B8' : '#A99C86');
    armGrad.addColorStop(1, '#69625A');
    ctx.fillStyle = armGrad;
    ctx.fillRect(cx - 5, footY - 24, 10, 10);
  }

  // Rosto e elmo
  ctx.fillStyle = '#E0C09B';
  ctx.beginPath();
  ctx.arc(cx, footY - 27, 3.6, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = unitType === 'legionarios' ? '#C7AE77' : faction.id === 'gaul' ? '#8B877E' : '#B89B62';
  ctx.beginPath();
  ctx.arc(cx, footY - 28.5, 4.1, Math.PI, 0);
  ctx.closePath();
  ctx.fill();

  // Crista imperial em legionários / infantaria pesada
  if (unitType === 'legionarios') {
    ctx.fillStyle = '#A82222';
    ctx.beginPath();
    ctx.ellipse(cx - 0.5, footY - 33.5, 5, 2.3, -0.1, 0, Math.PI * 2);
    ctx.fill();
  } else if (unitType === 'infantaria_pesada') {
    ctx.fillStyle = faction.secondary;
    ctx.beginPath();
    ctx.ellipse(cx, footY - 33, 3.8, 1.8, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // === FORMAÇÃO TESTUDO (Teto de escudos sobrepostos!) ===
  if (pose === 'testudo') {
    // Escudo frontal + escudo elevado sobre a cabeça
    ctx.fillStyle = faction.primary;
    ctx.strokeStyle = faction.shieldRim;
    ctx.lineWidth = 1.4;
    ctx.fillRect(cx - 9, footY - 24, 18, 17);
    ctx.strokeRect(cx - 9, footY - 24, 18, 17);
    // Motivo dourado
    ctx.fillStyle = faction.secondary;
    ctx.beginPath();
    ctx.arc(cx, footY - 15.5, 2.6, 0, Math.PI * 2);
    ctx.fill();
    // Teto superior
    ctx.fillStyle = faction.primary;
    ctx.beginPath();
    ctx.moveTo(cx - 11, footY - 25);
    ctx.lineTo(cx + 11, footY - 25);
    ctx.lineTo(cx + 9, footY - 33);
    ctx.lineTo(cx - 9, footY - 33);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    return;
  }

  // === ARMA ESPECÍFICA ===
  if (unitType === 'arqueiros') {
    ctx.strokeStyle = '#6E4822';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(cx + 6, footY - 20, 9.5, -Math.PI * 0.44, Math.PI * 0.44);
    ctx.stroke();
    ctx.strokeStyle = '#EFE5CE';
    ctx.lineWidth = 0.8;
    ctx.beginPath();
    ctx.moveTo(cx + 7.5, footY - 29);
    ctx.lineTo(pose === 'fight' ? cx + 3 : cx + 7.5, footY - 20);
    ctx.lineTo(cx + 7.5, footY - 11);
    ctx.stroke();
    return;
  }

  if (unitType === 'lanceiros') {
    ctx.strokeStyle = '#5A3A1E';
    ctx.lineWidth = 1.7;
    ctx.beginPath();
    ctx.moveTo(cx - 4, footY - 16);
    ctx.lineTo(cx + 15 + lunge, footY - (pose === 'fight' ? 21 : 34));
    ctx.stroke();
    ctx.fillStyle = '#ECE6DA';
    ctx.beginPath();
    ctx.moveTo(cx + 15 + lunge, footY - (pose === 'fight' ? 21 : 34));
    ctx.lineTo(cx + 19 + lunge, footY - (pose === 'fight' ? 20 : 37));
    ctx.lineTo(cx + 13 + lunge, footY - (pose === 'fight' ? 18 : 32));
    ctx.closePath();
    ctx.fill();
  } else {
    // Gládio / espada / dardo
    ctx.strokeStyle = '#E6E2D8';
    ctx.lineWidth = 2.1;
    ctx.beginPath();
    ctx.moveTo(cx + 4, footY - 19);
    ctx.lineTo(cx + 12 + lunge, pose === 'fight' ? footY - 22 : footY - 30);
    ctx.stroke();
  }

  // === ESCUDO HISTÓRICO POR FACÇÃO ===
  const sx = cx + 3.5;
  const sy = footY - 16;
  ctx.fillStyle = faction.primary;
  ctx.strokeStyle = faction.shieldRim;
  ctx.lineWidth = 1.2;

  if (faction.id === 'rome' && (unitType === 'legionarios' || unitType === 'infantaria_pesada')) {
    // Scutum retangular curvo com umbo dourado
    ctx.fillRect(sx - 4, sy - 8, 9, 16);
    ctx.strokeRect(sx - 4, sy - 8, 9, 16);
    ctx.fillStyle = faction.secondary;
    ctx.beginPath();
    ctx.arc(sx + 0.5, sy, 2, 0, Math.PI * 2);
    ctx.fill();
  } else if (faction.id === 'carthage' || faction.id === 'macedon') {
    // Escudo redondo púnico ou áspis macedônio com emblema dourado
    ctx.beginPath();
    ctx.arc(sx, sy, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = faction.secondary;
    ctx.beginPath();
    ctx.arc(sx, sy, faction.id === 'macedon' ? 2.8 : 2.2, 0, Math.PI * 2);
    ctx.fill();
  } else if (faction.id === 'egypt' || faction.id === 'seleucid') {
    // Escudo ptolomaico/selêucida chanfrado
    ctx.beginPath();
    ctx.ellipse(sx, sy, 5.8, 8.6, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = faction.secondary;
    ctx.beginPath();
    ctx.arc(sx, sy, 2.4, 0, Math.PI * 2);
    ctx.fill();
  } else {
    // Escudo oval celta/auxiliar
    ctx.beginPath();
    ctx.ellipse(sx, sy, 5.2, 8.2, 0.08, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = faction.secondary;
    ctx.fillRect(sx - 1, sy - 5, 2, 10);
  }
}

function drawBanner(
  ctx: CanvasRenderingContext2D,
  faction: (typeof FACTIONS)[number],
  frame: 0 | 1,
  _w: number,
  h: number,
): void {
  const cx = 10;
  const wave = frame === 0 ? -3 : 3;

  // Mastro dourado
  ctx.strokeStyle = '#D8B44B';
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.moveTo(cx, h - 4);
  ctx.lineTo(cx, 12);
  ctx.stroke();

  // Tecido do estandarte tremulando
  ctx.fillStyle = faction.primary;
  ctx.strokeStyle = faction.secondary;
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(cx + 1, 16);
  ctx.quadraticCurveTo(cx + 14, 15 + wave * 0.6, cx + 26, 17 + wave);
  ctx.lineTo(cx + 21, 25 + wave * 0.5);
  ctx.lineTo(cx + 26, 33 + wave);
  ctx.quadraticCurveTo(cx + 14, 31 + wave * 0.6, cx + 1, 32);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Emblema no pano e topo
  ctx.fillStyle = '#E7C96E';
  if (faction.id === 'rome') {
    // Águia estilizada no topo
    ctx.beginPath();
    ctx.moveTo(cx - 5, 11);
    ctx.lineTo(cx, 7);
    ctx.lineTo(cx + 5, 11);
    ctx.lineTo(cx, 14);
    ctx.closePath();
    ctx.fill();
    ctx.fillRect(cx + 7, 22, 9, 3);
  } else if (faction.id === 'carthage') {
    ctx.beginPath();
    ctx.arc(cx + 12, 24 + wave * 0.3, 4.5, 0, Math.PI * 2);
    ctx.fill();
  } else if (faction.id === 'macedon') {
    // Sol de Vergina de 8 raios
    const mx = cx + 12;
    const my = 24 + wave * 0.3;
    ctx.beginPath();
    ctx.arc(mx, my, 3.0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#E7C96E';
    ctx.lineWidth = 1.2;
    for (let i = 0; i < 8; i++) {
      const a = (i * Math.PI) / 4;
      ctx.beginPath();
      ctx.moveTo(mx + Math.cos(a) * 3, my + Math.sin(a) * 3);
      ctx.lineTo(mx + Math.cos(a) * 6.5, my + Math.sin(a) * 6.5);
      ctx.stroke();
    }
  } else if (faction.id === 'egypt') {
    // Disco solar alado
    const mx = cx + 12;
    const my = 24 + wave * 0.3;
    ctx.fillRect(mx - 7, my - 1.4, 14, 2.8);
    ctx.beginPath();
    ctx.arc(mx, my, 3.8, 0, Math.PI * 2);
    ctx.fill();
  } else if (faction.id === 'seleucid') {
    // Âncora/estrela imperial selêucida
    const mx = cx + 12;
    const my = 24 + wave * 0.3;
    ctx.fillRect(mx - 1.2, my - 5.5, 2.4, 11);
    ctx.fillRect(mx - 5, my + 2, 10, 2.2);
    ctx.fillRect(mx - 3.5, my - 4, 7, 1.8);
  } else {
    ctx.beginPath();
    ctx.moveTo(cx + 12, 19 + wave * 0.3);
    ctx.lineTo(cx + 17, 28 + wave * 0.3);
    ctx.lineTo(cx + 7, 28 + wave * 0.3);
    ctx.closePath();
    ctx.fill();
  }
}

function drawBattleTree(ctx: CanvasRenderingContext2D, kind: 'cypress' | 'pine' | 'oak', w: number, h: number): void {
  const cx = w / 2;
  const by = h - 12;

  ctx.fillStyle = 'rgba(18, 22, 12, 0.36)';
  ctx.beginPath();
  ctx.ellipse(cx + 12, by + 3, kind === 'cypress' ? 20 : 32, 12, 0.2, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#4B331D';
  ctx.fillRect(cx - 4, by - 22, 8, 23);

  if (kind === 'cypress') {
    const g = ctx.createLinearGradient(cx - 14, by - 78, cx + 14, by);
    g.addColorStop(0, '#62843C');
    g.addColorStop(0.5, '#345222');
    g.addColorStop(1, '#1B2D12');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.ellipse(cx, by - 46, 15, 36, 0, 0, Math.PI * 2);
    ctx.fill();
  } else if (kind === 'pine') {
    const layers = [
      [cx, by - 36, 30, 18, '#233A1D'],
      [cx - 3, by - 50, 26, 16, '#365829'],
      [cx + 4, by - 60, 20, 13, '#4F7438'],
    ] as const;
    for (const [lx, ly, rx, ry, col] of layers) {
      ctx.fillStyle = col;
      ctx.beginPath();
      ctx.ellipse(lx, ly, rx, ry, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  } else {
    const blobs = [
      [cx - 16, by - 42, 19, '#2A421C'],
      [cx + 15, by - 40, 18, '#2E491F'],
      [cx, by - 54, 24, '#43642B'],
      [cx - 7, by - 60, 14, '#5B7F3A'],
    ] as const;
    for (const [bx, by2, r, col] of blobs) {
      ctx.fillStyle = col;
      ctx.beginPath();
      ctx.arc(bx, by2, r, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

export function getUnitFrameSize(unitType: UnitTypeId): { w: number; h: number } {
  if (unitType === 'elefantes_guerra' || unitType === 'maquinas_cerco') return { w: 68, h: 56 };
  if (unitType === 'cavalaria') return { w: 52, h: 48 };
  return { w: 40, h: 44 };
}

export function getSoldierFrameName(
  factionId: FactionId,
  unitType: UnitTypeId,
  pose: PoseId,
  facingRight: boolean,
): string {
  const dir = facingRight ? 'R' : 'L';
  return `u_${factionId}_${unitType}_${pose}_${dir}`;
}

export function registerBattleSprites(scene: Phaser.Scene): void {
  if (scene.textures.exists(BATTLE_ATLAS_KEY)) return;

  // Coletar todas as entradas para empacotar em shelf-packing dentro de 1 único CanvasTexture
  interface Entry {
    name: string;
    w: number;
    h: number;
    draw: (ctx: CanvasRenderingContext2D, w: number, h: number) => void;
  }

  const entries: Entry[] = [];

  for (const fac of FACTIONS) {
    for (const ut of UNIT_TYPES) {
      const { w, h } = getUnitFrameSize(ut);
      const poses: PoseId[] =
        ut === 'cavalaria' || ut === 'elefantes_guerra' || ut === 'maquinas_cerco' || ut === 'arqueiros'
          ? ['march0', 'march1', 'fight', 'fallen']
          : ['march0', 'march1', 'fight', 'testudo', 'fallen'];

      for (const pose of poses) {
        for (const right of [true, false]) {
          const name = getSoldierFrameName(fac.id, ut, pose, right);
          entries.push({
            name,
            w,
            h,
            draw: (ctx, cw, ch) => {
              ctx.save();
              if (!right) {
                ctx.translate(cw, 0);
                ctx.scale(-1, 1);
              }
              drawSoldierFigure(ctx, fac, ut, pose, cw, ch);
              ctx.restore();
            },
          });
        }
      }
    }

    // Estandartes animados
    for (const frame of [0, 1] as const) {
      entries.push({
        name: `banner_${fac.id}_${frame}`,
        w: 44,
        h: 58,
        draw: (ctx, cw, ch) => drawBanner(ctx, fac, frame, cw, ch),
      });
    }
  }

  // Projéteis
  entries.push({
    name: 'arrow_R',
    w: 22,
    h: 8,
    draw: (ctx) => {
      ctx.strokeStyle = 'rgba(255, 244, 214, 0.35)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(0, 4);
      ctx.lineTo(14, 4);
      ctx.stroke();
      ctx.strokeStyle = '#6B4925';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(4, 4);
      ctx.lineTo(19, 4);
      ctx.stroke();
      ctx.fillStyle = '#EFE9DC';
      ctx.beginPath();
      ctx.moveTo(21, 4);
      ctx.lineTo(16, 1.8);
      ctx.lineTo(16, 6.2);
      ctx.closePath();
      ctx.fill();
    },
  });
  entries.push({
    name: 'arrow_L',
    w: 22,
    h: 8,
    draw: (ctx) => {
      ctx.save();
      ctx.translate(22, 0);
      ctx.scale(-1, 1);
      ctx.strokeStyle = 'rgba(255, 244, 214, 0.35)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(0, 4);
      ctx.lineTo(14, 4);
      ctx.stroke();
      ctx.strokeStyle = '#6B4925';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(4, 4);
      ctx.lineTo(19, 4);
      ctx.stroke();
      ctx.fillStyle = '#EFE9DC';
      ctx.beginPath();
      ctx.moveTo(21, 4);
      ctx.lineTo(16, 1.8);
      ctx.lineTo(16, 6.2);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    },
  });
  entries.push({
    name: 'stone',
    w: 14,
    h: 14,
    draw: (ctx) => {
      const g = ctx.createRadialGradient(5, 5, 1, 7, 7, 6);
      g.addColorStop(0, '#E8DFCC');
      g.addColorStop(1, '#6C6458');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(7, 7, 6, 0, Math.PI * 2);
      ctx.fill();
    },
  });

  // Partículas (poeira, faísca, folha ao vento, cratera)
  entries.push({
    name: 'dust',
    w: 24,
    h: 24,
    draw: (ctx) => {
      const g = ctx.createRadialGradient(12, 12, 1, 12, 12, 11);
      g.addColorStop(0, 'rgba(235, 212, 166, 0.85)');
      g.addColorStop(0.55, 'rgba(196, 166, 118, 0.42)');
      g.addColorStop(1, 'rgba(170, 140, 96, 0)');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, 24, 24);
    },
  });
  entries.push({
    name: 'spark',
    w: 14,
    h: 14,
    draw: (ctx) => {
      const g = ctx.createRadialGradient(7, 7, 1, 7, 7, 6.5);
      g.addColorStop(0, 'rgba(255, 248, 200, 1)');
      g.addColorStop(0.45, 'rgba(245, 178, 56, 0.85)');
      g.addColorStop(1, 'rgba(220, 110, 20, 0)');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, 14, 14);
    },
  });
  entries.push({
    name: 'leaf',
    w: 12,
    h: 8,
    draw: (ctx) => {
      ctx.fillStyle = 'rgba(202, 184, 112, 0.82)';
      ctx.beginPath();
      ctx.ellipse(6, 4, 5, 2.2, 0.35, 0, Math.PI * 2);
      ctx.fill();
    },
  });
  entries.push({
    name: 'crater',
    w: 28,
    h: 18,
    draw: (ctx) => {
      const g = ctx.createRadialGradient(14, 9, 2, 14, 9, 12);
      g.addColorStop(0, 'rgba(42, 30, 18, 0.55)');
      g.addColorStop(0.7, 'rgba(92, 70, 44, 0.28)');
      g.addColorStop(1, 'rgba(92, 70, 44, 0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.ellipse(14, 9, 13, 8, 0, 0, Math.PI * 2);
      ctx.fill();
    },
  });

  // Árvores detalhadas de batalha (em frames próprios no atlas)
  for (const kind of ['cypress', 'pine', 'oak'] as const) {
    entries.push({
      name: `battle_tree_${kind}`,
      w: 96,
      h: 96,
      draw: (ctx, cw, ch) => drawBattleTree(ctx, kind, cw, ch),
    });
  }

  // Shelf packing em atlas 1024 de largura (altura calculada)
  const atlasW = 1024;
  const pad = 2;
  let x = pad;
  let y = pad;
  let rowH = 0;
  const placed: Array<Entry & { px: number; py: number }> = [];

  for (const entry of entries) {
    if (x + entry.w + pad > atlasW) {
      x = pad;
      y += rowH + pad;
      rowH = 0;
    }
    placed.push({ ...entry, px: x, py: y });
    x += entry.w + pad;
    if (entry.h > rowH) rowH = entry.h;
  }

  const atlasH = Math.max(256, y + rowH + pad);
  const tex = scene.textures.createCanvas(BATTLE_ATLAS_KEY, atlasW, atlasH);
  if (!tex) return;
  const ctx = tex.getContext();
  ctx.clearRect(0, 0, atlasW, atlasH);

  for (const item of placed) {
    ctx.save();
    ctx.translate(item.px, item.py);
    item.draw(ctx, item.w, item.h);
    ctx.restore();
    tex.add(item.name, 0, item.px, item.py, item.w, item.h);
  }
  tex.refresh();
}
