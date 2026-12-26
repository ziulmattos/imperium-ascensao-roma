import Phaser from 'phaser';
import { UNIT_BY_ID } from '@/core/dataRegistry';
import type { FactionId, UnitTypeId } from '@/core/types';

export const BATTLE_ATLAS_KEY = 'battle_sprites_atlas';
export const HD_UNITS_ATLAS_KEY = 'hd_units_atlas';

export type PoseId = 'march0' | 'march1' | 'march2' | 'march3' | 'fight0' | 'fight1' | 'testudo' | 'fallen';

const HD_TESTUDO_UNITS: ReadonlySet<UnitTypeId> = new Set([
  'guarda_pretoriana',
  'legionarios',
  'infantaria_pesada',
]);

export function getHdSoldierFrameName(
  factionId: FactionId,
  unitType: UnitTypeId,
  pose: PoseId,
): string {
  if (pose === 'testudo' && HD_TESTUDO_UNITS.has(unitType)) {
    return `hd_${factionId}_${unitType}_testudo`;
  }
  if (pose === 'fight0' || pose === 'fight1' || pose === 'fallen') {
    return `hd_${factionId}_${unitType}_fight`;
  }
  return `hd_${factionId}_${unitType}_march`;
}

export function getHdOfficerFrameName(factionId: FactionId): string {
  return `hd_${factionId}_officer`;
}

export function getHdBannerFrameName(factionId: FactionId): string {
  return `hd_${factionId}_banner`;
}

export function getHdUnitRenderScale(unitType: UnitTypeId, factionId?: FactionId): number {
  if (unitType === 'elefantes_guerra') return 0.50;
  if (unitType === 'carros_guerra' || unitType === 'maquinas_cerco') return 0.42;
  if (
    unitType === 'cavalaria' ||
    unitType === 'companheiros_reais' ||
    unitType === 'catafractarios'
  ) {
    return 0.38;
  }
  if (
    unitType === 'lanceiros' &&
    (factionId === 'macedon' || factionId === 'seleucid' || factionId === 'egypt')
  ) {
    return 0.36;
  }
  return 0.32;
}

export function getHdShadowMetrics(unitType: UnitTypeId): { rx: number; ry: number } {
  if (unitType === 'elefantes_guerra') return { rx: 34, ry: 14 };
  if (unitType === 'carros_guerra') return { rx: 28, ry: 11 };
  if (unitType === 'maquinas_cerco') return { rx: 26, ry: 10 };
  if (
    unitType === 'cavalaria' ||
    unitType === 'companheiros_reais' ||
    unitType === 'catafractarios'
  ) {
    return { rx: 22, ry: 9 };
  }
  return { rx: 13, ry: 5.5 };
}

interface FactionPalette {
  id: FactionId;
  primary: string;
  primaryDark: string;
  secondary: string;
  shieldRim: string;
  tunic: string;
  cloak: string;
  metal: string;
  metalHi: string;
  metalDark: string;
  horseBody: string;
  horseMane: string;
  horseHi: string;
}

const FACTIONS: FactionPalette[] = [
  {
    id: 'rome',
    primary: '#9D1E1E',
    primaryDark: '#641010',
    secondary: '#E6C45A',
    shieldRim: '#DFBA50',
    tunic: '#8A1A1A',
    cloak: '#761414',
    metal: '#B5AFA4',
    metalHi: '#EFEAE0',
    metalDark: '#59534C',
    horseBody: '#7B4A27',
    horseMane: '#2E1A0D',
    horseHi: '#A86E43',
  },
  {
    id: 'carthage',
    primary: '#1E5E82',
    primaryDark: '#123A52',
    secondary: '#E8C662',
    shieldRim: '#D8B75E',
    tunic: '#1B5373',
    cloak: '#19455E',
    metal: '#B6A073',
    metalHi: '#EAD5A2',
    metalDark: '#635334',
    horseBody: '#9B6F46',
    horseMane: '#3D2715',
    horseHi: '#C8986A',
  },
  {
    id: 'gaul',
    primary: '#3A6934',
    primaryDark: '#234220',
    secondary: '#DFC07A',
    shieldRim: '#A58E5A',
    tunic: '#496E3D',
    cloak: '#2D5229',
    metal: '#96938C',
    metalHi: '#D3CFC6',
    metalDark: '#4F4D48',
    horseBody: '#5E4028',
    horseMane: '#23170D',
    horseHi: '#856041',
  },
  {
    id: 'macedon',
    primary: '#5E3B82',
    primaryDark: '#3A2154',
    secondary: '#E5C667',
    shieldRim: '#D9B652',
    tunic: '#4E316E',
    cloak: '#472863',
    metal: '#C2A368',
    metalHi: '#F0D79E',
    metalDark: '#69532F',
    horseBody: '#483D37',
    horseMane: '#1B1714',
    horseHi: '#74675F',
  },
  {
    id: 'egypt',
    primary: '#BA892A',
    primaryDark: '#7D5817',
    secondary: '#247296',
    shieldRim: '#E8CA6E',
    tunic: '#EAE0C6',
    cloak: '#236C8C',
    metal: '#C9A858',
    metalHi: '#F3DDA0',
    metalDark: '#735B24',
    horseBody: '#B59B78',
    horseMane: '#4E3D28',
    horseHi: '#DFC8A6',
  },
  {
    id: 'seleucid',
    primary: '#914F20',
    primaryDark: '#5E3011',
    secondary: '#EAC76A',
    shieldRim: '#DFB654',
    tunic: '#7D421A',
    cloak: '#6E2D1A',
    metal: '#C59A62',
    metalHi: '#F0CFA0',
    metalDark: '#6C4F2B',
    horseBody: '#6E4C36',
    horseMane: '#25170F',
    horseHi: '#9C7254',
  },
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
  'guarda_pretoriana',
  'batalhao_sagrado',
  'guerreiros_jurados',
  'companheiros_reais',
  'carros_guerra',
  'catafractarios',
];

function getStridePhase(pose: PoseId): number {
  switch (pose) {
    case 'march0':
      return 0;
    case 'march1':
      return Math.PI * 0.5;
    case 'march2':
      return Math.PI;
    case 'march3':
      return Math.PI * 1.5;
    default:
      return 0;
  }
}

function drawShieldEmblem(
  ctx: CanvasRenderingContext2D,
  faction: FactionPalette,
  sx: number,
  sy: number,
  scale = 1,
): void {
  ctx.fillStyle = faction.secondary;
  ctx.strokeStyle = faction.secondary;
  if (faction.id === 'rome') {
    // Winged thunderbolt (fulmina) + golden umbo boss
    ctx.lineWidth = 1.1 * scale;
    ctx.beginPath();
    ctx.moveTo(sx - 3.5 * scale, sy - 6 * scale);
    ctx.lineTo(sx + 3.5 * scale, sy + 6 * scale);
    ctx.moveTo(sx + 3.5 * scale, sy - 6 * scale);
    ctx.lineTo(sx - 3.5 * scale, sy + 6 * scale);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(sx, sy, 2.2 * scale, 0, Math.PI * 2);
    ctx.fill();
  } else if (faction.id === 'macedon') {
    // Vergina sunburst
    ctx.beginPath();
    ctx.arc(sx, sy, 1.8 * scale, 0, Math.PI * 2);
    ctx.fill();
    ctx.lineWidth = 0.85 * scale;
    for (let i = 0; i < 8; i++) {
      const a = (i * Math.PI) / 4;
      ctx.beginPath();
      ctx.moveTo(sx + Math.cos(a) * 1.8 * scale, sy + Math.sin(a) * 1.8 * scale);
      ctx.lineTo(sx + Math.cos(a) * 4.8 * scale, sy + Math.sin(a) * 4.8 * scale);
      ctx.stroke();
    }
  } else if (faction.id === 'carthage') {
    // Crescent and solar disc (Tanit)
    ctx.beginPath();
    ctx.arc(sx, sy - 1.5 * scale, 2.4 * scale, 0, Math.PI * 2);
    ctx.fill();
    ctx.lineWidth = 1.2 * scale;
    ctx.beginPath();
    ctx.arc(sx, sy + 1 * scale, 3.6 * scale, 0.25, Math.PI - 0.25);
    ctx.stroke();
  } else if (faction.id === 'egypt') {
    // Winged solar disc
    ctx.fillRect(sx - 4.4 * scale, sy - 0.9 * scale, 8.8 * scale, 1.8 * scale);
    ctx.beginPath();
    ctx.arc(sx, sy, 2.3 * scale, 0, Math.PI * 2);
    ctx.fill();
  } else if (faction.id === 'seleucid') {
    // Royal Seleucid anchor
    ctx.fillRect(sx - 0.8 * scale, sy - 4.2 * scale, 1.6 * scale, 8.4 * scale);
    ctx.fillRect(sx - 3.2 * scale, sy + 1.8 * scale, 6.4 * scale, 1.4 * scale);
    ctx.fillRect(sx - 2.2 * scale, sy - 2.6 * scale, 4.4 * scale, 1.2 * scale);
  } else {
    // Celtic vertical boss spina + stripes
    ctx.fillRect(sx - 0.9 * scale, sy - 6.8 * scale, 1.8 * scale, 13.6 * scale);
    ctx.beginPath();
    ctx.arc(sx, sy, 1.9 * scale, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawFactionShield(
  ctx: CanvasRenderingContext2D,
  faction: FactionPalette,
  unitType: UnitTypeId,
  sx: number,
  sy: number,
  scale = 1,
): void {
  ctx.save();
  ctx.translate(sx, sy);
  ctx.lineWidth = 1.3 * scale;
  ctx.strokeStyle = faction.shieldRim;

  if (unitType === 'guarda_pretoriana') {
    const g = ctx.createLinearGradient(-5.5 * scale, -10.5 * scale, 5.5 * scale, 10.5 * scale);
    g.addColorStop(0, '#9E1F46');
    g.addColorStop(0.5, '#6C1333');
    g.addColorStop(1, '#3D091D');
    ctx.fillStyle = g;
    ctx.strokeStyle = '#F2CE6B';
    ctx.lineWidth = 1.6 * scale;
    ctx.beginPath();
    ctx.roundRect(-5.5 * scale, -10.5 * scale, 11 * scale, 21 * scale, 2.4 * scale);
    ctx.fill();
    ctx.stroke();
    // Golden winged wreath & boss
    ctx.strokeStyle = '#F5DA82';
    ctx.lineWidth = 1.0 * scale;
    ctx.beginPath();
    ctx.moveTo(-4 * scale, -4.5 * scale);
    ctx.lineTo(0, -1 * scale);
    ctx.lineTo(4 * scale, -4.5 * scale);
    ctx.moveTo(-3.8 * scale, 4.5 * scale);
    ctx.lineTo(0, 1 * scale);
    ctx.lineTo(3.8 * scale, 4.5 * scale);
    ctx.stroke();
    ctx.fillStyle = '#F5DA82';
    ctx.beginPath();
    ctx.arc(0, 0, 2.3 * scale, 0, Math.PI * 2);
    ctx.fill();
  } else if (unitType === 'batalhao_sagrado') {
    const g = ctx.createRadialGradient(-2 * scale, -3 * scale, 1, 0, 0, 8.8 * scale);
    g.addColorStop(0, '#FFFFFF');
    g.addColorStop(0.75, '#EAE2CF');
    g.addColorStop(1, '#C9BE9F');
    ctx.fillStyle = g;
    ctx.strokeStyle = '#DFBA50';
    ctx.lineWidth = 1.6 * scale;
    ctx.beginPath();
    ctx.arc(0, 0, 8.6 * scale, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    // Golden Tanit crescent & solar disc on white aspis
    ctx.fillStyle = '#C9962B';
    ctx.strokeStyle = '#C9962B';
    ctx.beginPath();
    ctx.arc(0, -1.6 * scale, 2.2 * scale, 0, Math.PI * 2);
    ctx.fill();
    ctx.lineWidth = 1.3 * scale;
    ctx.beginPath();
    ctx.arc(0, 1.0 * scale, 3.8 * scale, 0.2, Math.PI - 0.2);
    ctx.stroke();
  } else if (unitType === 'guerreiros_jurados') {
    const g = ctx.createLinearGradient(-6.5 * scale, -10.5 * scale, 6.5 * scale, 10.5 * scale);
    g.addColorStop(0, '#447A3C');
    g.addColorStop(0.55, '#2B5326');
    g.addColorStop(1, '#1A3417');
    ctx.fillStyle = g;
    ctx.strokeStyle = '#E6C45A';
    ctx.lineWidth = 1.5 * scale;
    ctx.beginPath();
    ctx.moveTo(0, -10.6 * scale);
    ctx.lineTo(6.2 * scale, -6.2 * scale);
    ctx.lineTo(6.2 * scale, 6.2 * scale);
    ctx.lineTo(0, 10.6 * scale);
    ctx.lineTo(-6.2 * scale, 6.2 * scale);
    ctx.lineTo(-6.2 * scale, -6.2 * scale);
    ctx.closePath();
    ctx.fill();
    // Painted ivory-gold war stripes
    ctx.fillStyle = 'rgba(242, 224, 174, 0.55)';
    ctx.fillRect(-4.4 * scale, -6.2 * scale, 1.9 * scale, 12.4 * scale);
    ctx.fillRect(2.5 * scale, -6.2 * scale, 1.9 * scale, 12.4 * scale);
    ctx.stroke();
    drawShieldEmblem(ctx, faction, 0, 0, scale * 0.9);
  } else if (faction.id === 'rome' && (unitType === 'legionarios' || unitType === 'infantaria_pesada')) {
    const g = ctx.createLinearGradient(-5 * scale, -10 * scale, 5 * scale, 10 * scale);
    g.addColorStop(0, '#B92929');
    g.addColorStop(0.55, faction.primary);
    g.addColorStop(1, faction.primaryDark);
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.roundRect(-5 * scale, -10 * scale, 10 * scale, 20 * scale, 2.2 * scale);
    ctx.fill();
    ctx.stroke();
    drawShieldEmblem(ctx, faction, 0, 0, scale * 0.9);
  } else if (faction.id === 'carthage') {
    const g = ctx.createRadialGradient(-2 * scale, -3 * scale, 1, 0, 0, 8.5 * scale);
    g.addColorStop(0, '#F5F0E2');
    g.addColorStop(0.65, '#357EA6');
    g.addColorStop(1, faction.primaryDark);
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(0, 0, 8.2 * scale, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    drawShieldEmblem(ctx, faction, 0, 0, scale * 0.85);
  } else if (faction.id === 'macedon') {
    const g = ctx.createRadialGradient(-2 * scale, -3 * scale, 1, 0, 0, 8.5 * scale);
    g.addColorStop(0, '#8A5BB8');
    g.addColorStop(0.6, faction.primary);
    g.addColorStop(1, faction.primaryDark);
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(0, 0, 8.3 * scale, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    drawShieldEmblem(ctx, faction, 0, 0, scale * 0.95);
  } else if (faction.id === 'seleucid' && unitType === 'infantaria_pesada') {
    // Silver Shields (Argyraspides) gleam
    const g = ctx.createRadialGradient(-2 * scale, -3 * scale, 1, 0, 0, 8.5 * scale);
    g.addColorStop(0, '#F4F0E8');
    g.addColorStop(0.65, '#C4C0B6');
    g.addColorStop(1, '#78726A');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(0, 0, 8.4 * scale, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = faction.secondary;
    ctx.stroke();
    drawShieldEmblem(ctx, faction, 0, 0, scale * 0.9);
  } else if (faction.id === 'egypt' || faction.id === 'seleucid') {
    const g = ctx.createLinearGradient(-6 * scale, -10 * scale, 6 * scale, 10 * scale);
    g.addColorStop(0, faction.secondary);
    g.addColorStop(0.5, faction.primary);
    g.addColorStop(1, faction.primaryDark);
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.ellipse(0, 0, 6.6 * scale, 9.8 * scale, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    drawShieldEmblem(ctx, faction, 0, 0, scale * 0.85);
  } else {
    // Celtic / light oval shield with vertical stripes
    const g = ctx.createLinearGradient(-6 * scale, -9 * scale, 6 * scale, 9 * scale);
    g.addColorStop(0, faction.primary);
    g.addColorStop(1, faction.primaryDark);
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.ellipse(0, 0, 6.0 * scale, 9.8 * scale, 0.06, 0, Math.PI * 2);
    ctx.fill();
    if (faction.id === 'gaul') {
      ctx.fillStyle = 'rgba(235, 224, 192, 0.35)';
      ctx.fillRect(-3.8 * scale, -6.5 * scale, 1.8 * scale, 13 * scale);
      ctx.fillRect(2.0 * scale, -6.5 * scale, 1.8 * scale, 13 * scale);
    }
    ctx.stroke();
    drawShieldEmblem(ctx, faction, 0, 0, scale * 0.85);
  }
  ctx.restore();
}

function drawSoldierFigure(
  ctx: CanvasRenderingContext2D,
  faction: FactionPalette,
  unitType: UnitTypeId,
  pose: PoseId,
  w: number,
  h: number,
): void {
  const isSpear = unitType === 'lanceiros' || unitType === 'batalhao_sagrado';
  const isEle = unitType === 'elefantes_guerra';
  const isChariot = unitType === 'carros_guerra';
  const isCav =
    unitType === 'cavalaria' ||
    unitType === 'companheiros_reais' ||
    unitType === 'catafractarios';
  const isSiege = unitType === 'maquinas_cerco';

  // Shift spearmen slightly left so long sarissa/pike fits forward inside frame
  const cx = isSpear ? w * 0.38 : w * 0.5;
  const footY = h - 8;

  if (pose === 'fallen') {
    if (isChariot) {
      ctx.fillStyle = 'rgba(18, 12, 8, 0.32)';
      ctx.beginPath();
      ctx.ellipse(w * 0.5, footY - 4, 28, 8, 0.12, 0, Math.PI * 2);
      ctx.fill();
      ctx.save();
      ctx.translate(w * 0.48, footY - 12);
      ctx.rotate(-0.28);
      // Overturned gilded Egyptian cab
      ctx.fillStyle = '#B88B2A';
      ctx.strokeStyle = '#4A340C';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.roundRect(-14, -8, 22, 16, 4);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#247296';
      ctx.fillRect(-10, -4, 14, 5);
      // Broken spoked wheel + bronze scythe
      ctx.fillStyle = '#4C3016';
      ctx.beginPath();
      ctx.arc(8, 2, 10, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#E6C45A';
      ctx.lineWidth = 1.8;
      ctx.stroke();
      ctx.strokeStyle = '#ECE6DA';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(8, 2);
      ctx.lineTo(22, 8);
      ctx.stroke();
      ctx.restore();
      return;
    }

    ctx.fillStyle = 'rgba(18, 12, 8, 0.28)';
    ctx.beginPath();
    ctx.ellipse(w * 0.5, footY - 4, 16, 6, 0.16, 0, Math.PI * 2);
    ctx.fill();
    ctx.save();
    ctx.translate(w * 0.5 - 2, footY - 6);
    ctx.rotate(-0.18);
    ctx.fillStyle = unitType === 'batalhao_sagrado' ? '#F2EEE2' : faction.tunic;
    ctx.fillRect(-11, -4.5, 18, 8.5);
    ctx.fillStyle = unitType === 'guarda_pretoriana' ? '#D9B14C' : faction.metal;
    ctx.fillRect(-4, -4.5, 9, 8.5);
    ctx.fillStyle = '#D7B892';
    ctx.beginPath();
    ctx.arc(9.5, -0.5, 3.8, 0, Math.PI * 2);
    ctx.fill();
    drawFactionShield(ctx, faction, unitType, -3, 2.5, 0.72);
    ctx.restore();
    return;
  }

  // Ground ambient shadow
  ctx.fillStyle = 'rgba(16, 11, 7, 0.38)';
  ctx.beginPath();
  ctx.ellipse(
    cx + 1,
    footY + 1.5,
    isEle ? 28 : isChariot ? 32 : isSiege ? 26 : isCav ? 21 : 12,
    isEle ? 10 : isChariot ? 7.5 : 5.5,
    0,
    0,
    Math.PI * 2,
  );
  ctx.fill();

  const phase = getStridePhase(pose);
  const isMarch = pose.startsWith('march');
  const stride = isMarch ? Math.sin(phase) * 3.4 : 0;
  const bob = isMarch ? Math.abs(Math.cos(phase)) * 1.4 : 0;
  const isWindup = pose === 'fight0';
  const isStrike = pose === 'fight1';
  const lunge = isStrike ? 4.5 : isWindup ? -1.8 : 0;

  // === WAR ELEPHANT ===
  if (isEle) {
    const legA = isMarch ? Math.sin(phase) * 3 : 0;
    const trunkLift = isStrike ? -10 : isWindup ? -6 : 0;
    ctx.fillStyle = '#4B4640';
    ctx.fillRect(cx - 21 + legA, footY - 15, 8.5, 16);
    ctx.fillRect(cx - 7 - legA, footY - 15, 8.5, 16);
    ctx.fillRect(cx + 8 + legA, footY - 15, 8.5, 16);
    // Toenails
    ctx.fillStyle = '#DED5C0';
    for (const lx of [cx - 19 + legA, cx - 5 - legA, cx + 10 + legA]) {
      ctx.fillRect(lx, footY - 1, 5, 2);
    }

    // Body with 3-tone shading
    const bg = ctx.createLinearGradient(cx - 10, footY - 42, cx + 10, footY - 10);
    bg.addColorStop(0, '#9B9388');
    bg.addColorStop(0.5, '#736C64');
    bg.addColorStop(1, '#4A453F');
    ctx.fillStyle = bg;
    ctx.beginPath();
    ctx.ellipse(cx - 3, footY - 26 - bob * 0.5, 25, 16.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#2B251F';
    ctx.lineWidth = 1.4;
    ctx.stroke();

    // Rich caparison blanket
    ctx.fillStyle = faction.primary;
    ctx.beginPath();
    ctx.roundRect(cx - 17, footY - 37 - bob * 0.5, 26, 20, 2);
    ctx.fill();
    ctx.strokeStyle = faction.secondary;
    ctx.lineWidth = 1.8;
    ctx.stroke();
    // Gold fringe dots
    ctx.fillStyle = faction.secondary;
    for (let i = 0; i < 4; i++) {
      ctx.fillRect(cx - 15 + i * 6, footY - 19.5 - bob * 0.5, 3, 2);
    }

    // Crenelated wooden howdah tower with shields
    ctx.fillStyle = '#754C24';
    ctx.fillRect(cx - 15, footY - 51 - bob * 0.5, 22, 15);
    ctx.strokeStyle = '#38220E';
    ctx.lineWidth = 1.2;
    ctx.strokeRect(cx - 15, footY - 51 - bob * 0.5, 22, 15);
    ctx.fillStyle = faction.secondary;
    ctx.fillRect(cx - 16, footY - 53 - bob * 0.5, 24, 3);
    drawFactionShield(ctx, faction, 'infantaria_pesada', cx - 4, footY - 43.5 - bob * 0.5, 0.52);
    // Two crew heads in tower
    for (const hx of [cx - 10, cx + 1]) {
      ctx.fillStyle = '#DFC098';
      ctx.beginPath();
      ctx.arc(hx, footY - 56 - bob * 0.5, 3.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = faction.metal;
      ctx.beginPath();
      ctx.arc(hx, footY - 57.5 - bob * 0.5, 3.6, Math.PI, 0);
      ctx.fill();
    }

    // Head, armored brow (Seleucid/Carthage), ear, trunk, tusks
    ctx.fillStyle = '#807970';
    ctx.beginPath();
    ctx.ellipse(cx + 18, footY - 29 - bob * 0.5, 11, 12, 0.14, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#2E2822';
    ctx.stroke();
    // Ear
    ctx.fillStyle = '#625C54';
    ctx.beginPath();
    ctx.ellipse(cx + 10, footY - 29 - bob * 0.5, 7, 10, -0.25, 0, Math.PI * 2);
    ctx.fill();
    if (faction.id === 'seleucid' || faction.id === 'carthage') {
      // Forehead bronze armor plate
      ctx.fillStyle = faction.metal;
      ctx.beginPath();
      ctx.moveTo(cx + 14, footY - 39 - bob * 0.5);
      ctx.lineTo(cx + 26, footY - 34 - bob * 0.5);
      ctx.lineTo(cx + 23, footY - 25 - bob * 0.5);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = faction.secondary;
      ctx.lineWidth = 1.2;
      ctx.stroke();
    }
    // Trunk
    ctx.strokeStyle = '#736C64';
    ctx.lineWidth = 6;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(cx + 25, footY - 26 - bob * 0.5);
    ctx.quadraticCurveTo(cx + 35, footY - 15 + trunkLift, cx + 28 + lunge, footY - 7 + trunkLift);
    ctx.stroke();
    // Tusks
    ctx.strokeStyle = '#FAF3E0';
    ctx.lineWidth = 3.0;
    ctx.beginPath();
    ctx.moveTo(cx + 22, footY - 22 - bob * 0.5);
    ctx.quadraticCurveTo(cx + 34, footY - 19, cx + 38, footY - 28 - (isStrike ? 4 : 0));
    ctx.stroke();
    return;
  }

  // === SIEGE ENGINE (BALLISTA / ONAGER) ===
  if (isSiege) {
    // Timber base frame
    ctx.fillStyle = '#6B421E';
    ctx.fillRect(cx - 22, footY - 16, 44, 9);
    ctx.strokeStyle = '#2B190A';
    ctx.lineWidth = 1.4;
    ctx.strokeRect(cx - 22, footY - 16, 44, 9);
    // Torsion iron bands
    ctx.fillStyle = '#5B5650';
    ctx.fillRect(cx - 4, footY - 21, 10, 6);
    // Spoked wheels
    for (const wx of [cx - 15, cx + 15]) {
      ctx.fillStyle = '#472B14';
      ctx.beginPath();
      ctx.arc(wx, footY - 7, 7.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#C9A86A';
      ctx.lineWidth = 1.5;
      ctx.stroke();
      ctx.strokeStyle = '#8C5F32';
      ctx.lineWidth = 1.2;
      const rot = isMarch ? phase : 0;
      for (let i = 0; i < 4; i++) {
        const a = rot + (i * Math.PI) / 4;
        ctx.beginPath();
        ctx.moveTo(wx - Math.cos(a) * 6, footY - 7 - Math.sin(a) * 6);
        ctx.lineTo(wx + Math.cos(a) * 6, footY - 7 + Math.sin(a) * 6);
        ctx.stroke();
      }
    }
    // Throwing arm animation (windup vs firing forward!)
    const armTipX = isStrike ? cx + 19 : isWindup ? cx - 12 : cx + 6;
    const armTipY = isStrike ? footY - 38 : isWindup ? footY - 34 : footY - 42;
    ctx.strokeStyle = '#8A5A2A';
    ctx.lineWidth = 4.6;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(cx + 1, footY - 17);
    ctx.lineTo(armTipX, armTipY);
    ctx.stroke();
    // Rope/crossbar
    ctx.strokeStyle = '#E5D3A6';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(cx + 10, footY - 29);
    ctx.lineTo(cx + 26, footY - 20);
    ctx.stroke();
    // Boulder payload (released on strike)
    if (!isStrike) {
      ctx.fillStyle = '#C8BDA8';
      ctx.beginPath();
      ctx.arc(armTipX, armTipY - 2, 5.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#524A3E';
      ctx.lineWidth = 1;
      ctx.stroke();
    }
    // Engineer crewman
    ctx.fillStyle = faction.tunic;
    ctx.fillRect(cx - 21, footY - 32, 9, 16);
    ctx.fillStyle = '#E0C09B';
    ctx.beginPath();
    ctx.arc(cx - 16.5, footY - 36, 3.8, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = faction.metal;
    ctx.beginPath();
    ctx.arc(cx - 16.5, footY - 37.5, 4.2, Math.PI, 0);
    ctx.fill();
    return;
  }

  // === EGYPTIAN SCYTHED WAR CHARIOT (CARROS DE GUERRA) ===
  if (isChariot) {
    const gallop = isMarch ? Math.sin(phase) * 4.2 : isStrike ? 2.8 : 0;
    const wheelRot = isMarch ? phase * 1.4 : isStrike ? 0.6 : 0;

    // Far (background) twin horse silhouette
    ctx.strokeStyle = '#6A5337';
    ctx.lineWidth = 2.6;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(cx + 2, footY - 15);
    ctx.lineTo(cx - 1 - gallop * 0.8, footY);
    ctx.moveTo(cx + 19, footY - 15);
    ctx.lineTo(cx + 23 + gallop * 0.8, footY);
    ctx.stroke();
    ctx.fillStyle = '#9E825E';
    ctx.beginPath();
    ctx.ellipse(cx + 10, footY - 21 - bob * 0.7, 14, 7.5, -0.05, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(cx + 17, footY - 24 - bob * 0.7);
    ctx.lineTo(cx + 25, footY - 36 - bob * 0.7);
    ctx.lineTo(cx + 31, footY - 31 - bob * 0.7);
    ctx.lineTo(cx + 23, footY - 18 - bob * 0.7);
    ctx.closePath();
    ctx.fill();

    // Wooden draught pole & reins linking chariot cab to horses
    ctx.strokeStyle = '#734B24';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(cx - 9, footY - 15 - bob * 0.4);
    ctx.lineTo(cx + 21, footY - 20 - bob * 0.6);
    ctx.stroke();
    ctx.strokeStyle = '#E8CA6E';
    ctx.lineWidth = 1.0;
    ctx.beginPath();
    ctx.moveTo(cx - 13, footY - 30 - bob * 0.4);
    ctx.lineTo(cx + 22, footY - 29 - bob * 0.6);
    ctx.stroke();

    // Near (foreground) horse with Egyptian plumed bridle
    ctx.strokeStyle = '#4B341E';
    ctx.lineWidth = 2.9;
    ctx.beginPath();
    ctx.moveTo(cx + 4, footY - 14);
    ctx.lineTo(cx + 1 + gallop, footY + 1);
    ctx.moveTo(cx + 10, footY - 14);
    ctx.lineTo(cx + 9 - gallop, footY + 1);
    ctx.moveTo(cx + 20, footY - 14);
    ctx.lineTo(cx + 24 - gallop, footY + 1);
    ctx.moveTo(cx + 24, footY - 14);
    ctx.lineTo(cx + 28 + gallop, footY + 1);
    ctx.stroke();
    ctx.strokeStyle = faction.horseMane;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(cx - 2, footY - 20 - bob);
    ctx.quadraticCurveTo(cx - 8, footY - 15 - bob, cx - 6, footY - 8);
    ctx.stroke();

    const hg = ctx.createLinearGradient(cx + 4, footY - 26, cx + 22, footY - 10);
    hg.addColorStop(0, faction.horseHi);
    hg.addColorStop(0.55, faction.horseBody);
    hg.addColorStop(1, '#7B603C');
    ctx.fillStyle = hg;
    ctx.beginPath();
    ctx.ellipse(cx + 13, footY - 18 - bob, 14.5, 7.8, -0.05, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#2B1D10';
    ctx.lineWidth = 1.0;
    ctx.stroke();

    // Horse lapis-and-gold chest harness
    ctx.fillStyle = faction.secondary;
    ctx.fillRect(cx + 14, footY - 24 - bob, 8, 9);
    ctx.strokeStyle = faction.shieldRim;
    ctx.lineWidth = 1.0;
    ctx.strokeRect(cx + 14, footY - 24 - bob, 8, 9);

    ctx.fillStyle = faction.horseBody;
    ctx.beginPath();
    ctx.moveTo(cx + 19, footY - 21 - bob);
    ctx.lineTo(cx + 28, footY - 34 - bob);
    ctx.lineTo(cx + 34, footY - 29 - bob);
    ctx.lineTo(cx + 25, footY - 16 - bob);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#2B1D10';
    ctx.stroke();
    // Egyptian royal horse plume
    ctx.fillStyle = '#E8CA6E';
    ctx.beginPath();
    ctx.ellipse(cx + 28, footY - 37 - bob, 3.2, 2.2, -0.25, 0, Math.PI * 2);
    ctx.fill();

    // Chariot crew: driver (nemes) + warrior with bronze spear
    // Driver
    ctx.fillStyle = '#EAE0C6';
    ctx.fillRect(cx - 21, footY - 34 - bob * 0.4, 7, 10);
    ctx.fillStyle = '#DFC098';
    ctx.beginPath();
    ctx.arc(cx - 17.5, footY - 37 - bob * 0.4, 3.6, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#247296';
    ctx.beginPath();
    ctx.arc(cx - 17.5, footY - 38.2 - bob * 0.4, 4.1, Math.PI, 0);
    ctx.fill();
    ctx.fillStyle = '#E8CA6E';
    ctx.fillRect(cx - 21.5, footY - 38.8 - bob * 0.4, 8, 1.3);

    // Armored warrior leaning forward
    ctx.fillStyle = '#C9A858';
    ctx.fillRect(cx - 13, footY - 35 - bob * 0.4, 8, 11);
    ctx.fillStyle = '#DFC098';
    ctx.beginPath();
    ctx.arc(cx - 9, footY - 38 - bob * 0.4, 3.7, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#D9B44C';
    ctx.beginPath();
    ctx.arc(cx - 9, footY - 39.2 - bob * 0.4, 4.2, Math.PI, 0);
    ctx.fill();
    // Forward thrusting bronze spear
    ctx.strokeStyle = '#5E3D1E';
    ctx.lineWidth = 1.9;
    ctx.beginPath();
    ctx.moveTo(cx - 14, footY - 30 - bob * 0.4);
    ctx.lineTo(cx + 12 + lunge, isStrike ? footY - 28 : footY - 35 - bob * 0.4);
    ctx.stroke();
    ctx.fillStyle = '#F5DDA2';
    ctx.beginPath();
    ctx.moveTo(cx + 12 + lunge, isStrike ? footY - 28 : footY - 35 - bob * 0.4);
    ctx.lineTo(cx + 17 + lunge, (isStrike ? footY - 27 : footY - 36 - bob * 0.4));
    ctx.lineTo(cx + 11 + lunge, (isStrike ? footY - 25 : footY - 32 - bob * 0.4));
    ctx.closePath();
    ctx.fill();

    // Gilded Egyptian curved chariot cab with winged solar disc
    const cg = ctx.createLinearGradient(cx - 22, footY - 28, cx - 6, footY - 12);
    cg.addColorStop(0, '#E8C45E');
    cg.addColorStop(0.55, '#BA892A');
    cg.addColorStop(1, '#704E14');
    ctx.fillStyle = cg;
    ctx.strokeStyle = '#3B270A';
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.moveTo(cx - 22, footY - 11 - bob * 0.3);
    ctx.lineTo(cx - 22, footY - 26 - bob * 0.3);
    ctx.quadraticCurveTo(cx - 12, footY - 29 - bob * 0.3, cx - 6, footY - 21 - bob * 0.3);
    ctx.lineTo(cx - 6, footY - 11 - bob * 0.3);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Lapis stripe & solar disc on cab
    ctx.fillStyle = '#247296';
    ctx.fillRect(cx - 20, footY - 22 - bob * 0.3, 12, 3.2);
    ctx.fillStyle = '#F8E398';
    ctx.beginPath();
    ctx.arc(cx - 14, footY - 17 - bob * 0.3, 2.3, 0, Math.PI * 2);
    ctx.fill();

    // Spinning spoked chariot wheel
    const wx = cx - 18;
    const wy = footY - 9;
    ctx.fillStyle = '#3E2612';
    ctx.beginPath();
    ctx.arc(wx, wy, 9.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#E8C662';
    ctx.lineWidth = 1.8;
    ctx.stroke();
    ctx.strokeStyle = '#9C7036';
    ctx.lineWidth = 1.2;
    for (let i = 0; i < 6; i++) {
      const a = wheelRot + (i * Math.PI) / 3;
      ctx.beginPath();
      ctx.moveTo(wx - Math.cos(a) * 8.2, wy - Math.sin(a) * 8.2);
      ctx.lineTo(wx + Math.cos(a) * 8.2, wy + Math.sin(a) * 8.2);
      ctx.stroke();
    }
    // Iconic projecting bronze scythe blade mounted on wheel hub!
    ctx.strokeStyle = '#F2EFE6';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(wx, wy);
    ctx.quadraticCurveTo(wx + 9, wy + 1, wx + 15, wy + 6);
    ctx.moveTo(wx, wy);
    ctx.quadraticCurveTo(wx - 7, wy - 2, wx - 11, wy + 4);
    ctx.stroke();
    ctx.fillStyle = '#E8C662';
    ctx.beginPath();
    ctx.arc(wx, wy, 2.6, 0, Math.PI * 2);
    ctx.fill();
    return;
  }

  // === CAVALRY (INCLUDING COMPANION CAVALRY & CATAPHRACTS!) ===
  if (isCav) {
    const isCataphract = unitType === 'catafractarios' || faction.id === 'seleucid';
    const isCompanion = unitType === 'companheiros_reais';
    const gallop = isMarch ? Math.sin(phase) * 4.5 : isStrike ? 2.5 : 0;
    // Horse legs (armored greaves on catafractarios)
    ctx.strokeStyle = isCataphract ? '#A69062' : '#3C2312';
    ctx.lineWidth = isCataphract ? 3.3 : 3.0;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(cx - 11, footY - 14);
    ctx.lineTo(cx - 14 + gallop, footY + 1);
    ctx.moveTo(cx - 6, footY - 14);
    ctx.lineTo(cx - 5 - gallop, footY + 1);
    ctx.moveTo(cx + 8, footY - 14);
    ctx.lineTo(cx + 12 - gallop, footY + 1);
    ctx.moveTo(cx + 12, footY - 14);
    ctx.lineTo(cx + 16 + gallop, footY + 1);
    ctx.stroke();

    // Horse tail
    ctx.strokeStyle = faction.horseMane;
    ctx.lineWidth = 3.0;
    ctx.beginPath();
    ctx.moveTo(cx - 16, footY - 19 - bob);
    ctx.quadraticCurveTo(cx - 26, footY - 16 - bob, cx - 23 - gallop * 0.4, footY - 7);
    ctx.stroke();

    // Horse body with metallic scale barding for Cataphracts!
    const hg = ctx.createLinearGradient(cx - 10, footY - 26, cx + 10, footY - 10);
    if (isCataphract) {
      hg.addColorStop(0, '#F4ECD8');
      hg.addColorStop(0.45, faction.metal);
      hg.addColorStop(1, '#584938');
    } else {
      hg.addColorStop(0, faction.horseHi);
      hg.addColorStop(0.55, faction.horseBody);
      hg.addColorStop(1, faction.horseMane);
    }
    ctx.fillStyle = hg;
    ctx.beginPath();
    ctx.ellipse(cx, footY - 18 - bob, 17, 9, -0.04, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#25180E';
    ctx.lineWidth = 1.1;
    ctx.stroke();

    if (unitType === 'catafractarios') {
      // Shimmering scale barding pattern along horse flank
      ctx.strokeStyle = 'rgba(255, 240, 200, 0.52)';
      ctx.lineWidth = 0.85;
      for (const sx of [-10, -4, 2, 8]) {
        ctx.beginPath();
        ctx.moveTo(cx + sx, footY - 23 - bob);
        ctx.lineTo(cx + sx + 2, footY - 13 - bob);
        ctx.stroke();
      }
    }

    // Saddle cloth / royal caparison
    if (isCompanion) {
      ctx.fillStyle = '#5B2B85';
      ctx.beginPath();
      ctx.roundRect(cx - 13, footY - 26 - bob, 22, 13, 2);
      ctx.fill();
      ctx.strokeStyle = '#F0CF68';
      ctx.lineWidth = 1.5;
      ctx.stroke();
    } else {
      ctx.fillStyle = isCataphract ? '#7B2C1D' : faction.primary;
      ctx.fillRect(cx - 8, footY - 25 - bob, 14, 10);
      ctx.strokeStyle = faction.secondary;
      ctx.lineWidth = 1.1;
      ctx.strokeRect(cx - 8, footY - 25 - bob, 14, 10);
    }

    // Horse neck and head
    ctx.fillStyle = isCataphract ? faction.metal : faction.horseBody;
    ctx.beginPath();
    ctx.moveTo(cx + 9, footY - 21 - bob);
    ctx.lineTo(cx + 19, footY - 34 - bob);
    ctx.lineTo(cx + 25, footY - 29 - bob);
    ctx.lineTo(cx + 15, footY - 15 - bob);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#25180E';
    ctx.stroke();
    // Armored chanfron on Companion / Cataphract horse head
    if (isCataphract || isCompanion) {
      ctx.strokeStyle = isCompanion ? '#F0CF68' : faction.secondary;
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.moveTo(cx + 15, footY - 27 - bob);
      ctx.lineTo(cx + 23, footY - 29 - bob);
      ctx.stroke();
    }

    // Rider cloak
    ctx.fillStyle = isCompanion ? '#692C96' : unitType === 'catafractarios' ? '#8C251B' : faction.cloak;
    ctx.beginPath();
    ctx.moveTo(cx - 3, footY - 36 - bob);
    ctx.lineTo(cx - (isCompanion ? 23 : 20) - Math.abs(stride) * 0.7, footY - 26 - bob);
    ctx.lineTo(cx - 12, footY - 19 - bob);
    ctx.closePath();
    ctx.fill();

    // Rider torso
    ctx.fillStyle =
      isCataphract || isCompanion || faction.id === 'rome' ? faction.metal : faction.tunic;
    ctx.fillRect(cx - 5, footY - 36 - bob, 10, 14);
    ctx.strokeStyle = isCompanion || unitType === 'catafractarios' ? '#F0CF68' : '#2A1D12';
    ctx.lineWidth = 1;
    ctx.strokeRect(cx - 5, footY - 36 - bob, 10, 14);

    // Head + helmet + plume (masked helm for Cataphract, Boeotian golden helm for Companion)
    ctx.fillStyle = unitType === 'catafractarios' ? '#9C9488' : '#DFC098';
    ctx.beginPath();
    ctx.arc(cx, footY - 40 - bob, 4.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = isCompanion ? '#E8C55E' : faction.metal;
    ctx.beginPath();
    ctx.arc(cx, footY - 41.5 - bob, 4.8, Math.PI, 0);
    ctx.fill();
    if (unitType === 'catafractarios') {
      // Mask faceplate visor slit
      ctx.fillStyle = '#332C24';
      ctx.fillRect(cx + 1.2, footY - 41 - bob, 3.2, 1.4);
    }
    ctx.fillStyle = isCompanion ? '#833FB8' : unitType === 'catafractarios' ? '#A32B1D' : faction.primary;
    ctx.beginPath();
    ctx.ellipse(cx - 1, footY - 47.5 - bob, isCompanion || unitType === 'catafractarios' ? 7.2 : 6, 2.7, -0.22, 0, Math.PI * 2);
    ctx.fill();

    // Long cavalry spear / Xyston / Kontos
    const lanceLen = unitType === 'catafractarios' ? 32 : isCompanion ? 29 : 26;
    const spearY = isStrike ? footY - 26 : isWindup ? footY - 38 : footY - 33;
    ctx.strokeStyle = '#5B391A';
    ctx.lineWidth = isCataphract || isCompanion ? 2.2 : 2.0;
    ctx.beginPath();
    ctx.moveTo(cx - 12, footY - 28 - bob);
    ctx.lineTo(cx + lanceLen + lunge, spearY - bob);
    ctx.stroke();
    ctx.fillStyle = '#F5F0E4';
    ctx.beginPath();
    ctx.moveTo(cx + lanceLen + lunge, spearY - bob);
    ctx.lineTo(cx + lanceLen + 5 + lunge, spearY - bob + 1);
    ctx.lineTo(cx + lanceLen - 2 + lunge, spearY - bob - 2.6);
    ctx.closePath();
    ctx.fill();

    if (unitType !== 'catafractarios') {
      drawFactionShield(ctx, faction, unitType, cx + 4, footY - 26 - bob, 0.72);
    }
    return;
  }

  // === INFANTRY (6 DISTINCT FACTIONS!) ===
  // Legs / trousers
  ctx.strokeStyle = faction.id === 'gaul' ? '#36542B' : '#3C2819';
  ctx.lineWidth = 3.0;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(cx - 3, footY - 13 - bob);
  ctx.lineTo(cx - 4 + stride, footY + 0.5);
  ctx.moveTo(cx + 3, footY - 13 - bob);
  ctx.lineTo(cx + 4 - stride, footY + 0.5);
  ctx.stroke();
  // Sandals/boots
  ctx.fillStyle = '#2B1B0F';
  ctx.fillRect(cx - 6 + stride, footY - 1, 4.5, 2.5);
  ctx.fillRect(cx + 2 - stride, footY - 1, 4.5, 2.5);

  // Flowing cloak for heavy infantry, legionaries & elites
  if (
    unitType === 'legionarios' ||
    unitType === 'infantaria_pesada' ||
    unitType === 'guarda_pretoriana' ||
    unitType === 'guerreiros_jurados'
  ) {
    ctx.fillStyle = unitType === 'guarda_pretoriana' ? '#6E1535' : faction.cloak;
    ctx.beginPath();
    ctx.moveTo(cx - 5, footY - 30 - bob);
    ctx.lineTo(cx - (unitType === 'guarda_pretoriana' ? 14 : 12) - Math.abs(stride) * 0.4, footY - 12 - bob);
    ctx.lineTo(cx + 2, footY - 12 - bob);
    ctx.closePath();
    ctx.fill();
    if (unitType === 'guarda_pretoriana') {
      // Gold imperial hem
      ctx.strokeStyle = '#F2CE6B';
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.moveTo(cx - 14 - Math.abs(stride) * 0.4, footY - 12 - bob);
      ctx.lineTo(cx + 2, footY - 12 - bob);
      ctx.stroke();
    } else if (faction.id === 'gaul') {
      // Checkered Celtic cloak stripe
      ctx.fillStyle =
        unitType === 'guerreiros_jurados' ? 'rgba(240, 208, 108, 0.72)' : 'rgba(223, 192, 122, 0.45)';
      ctx.fillRect(cx - 9, footY - 22 - bob, 6, 2.2);
      if (unitType === 'guerreiros_jurados') {
        ctx.fillRect(cx - 10, footY - 17 - bob, 7, 2.0);
      }
    }
  }

  // Torso (bare-chested woad warrior for Gaul light infantry!)
  if (faction.id === 'gaul' && unitType === 'infantaria_leve') {
    ctx.fillStyle = '#DDB892';
    ctx.fillRect(cx - 6, footY - 30 - bob, 12, 12);
    // Blue woad war paint swirl
    ctx.fillStyle = '#2E628E';
    ctx.fillRect(cx - 4, footY - 28 - bob, 3, 7);
    ctx.fillStyle = faction.tunic;
    ctx.fillRect(cx - 6, footY - 19 - bob, 12, 7);
  } else {
    ctx.fillStyle =
      unitType === 'batalhao_sagrado'
        ? '#F2EEE2'
        : unitType === 'guarda_pretoriana'
          ? '#6E1535'
          : faction.tunic;
    ctx.fillRect(cx - 6, footY - 30 - bob, 12, 18);
    // Pteruges skirt trim for Mediterranean heavy troops
    if (
      faction.id === 'rome' ||
      faction.id === 'macedon' ||
      faction.id === 'seleucid' ||
      unitType === 'batalhao_sagrado'
    ) {
      ctx.fillStyle = unitType === 'guarda_pretoriana' ? '#F2CE6B' : '#E5D8B8';
      ctx.fillRect(cx - 5.5, footY - 16 - bob, 11, 3.5);
    }
    if (
      unitType === 'legionarios' ||
      unitType === 'infantaria_pesada' ||
      unitType === 'lanceiros' ||
      unitType === 'guarda_pretoriana' ||
      unitType === 'batalhao_sagrado' ||
      unitType === 'guerreiros_jurados'
    ) {
      const ag = ctx.createLinearGradient(cx - 6, footY - 30 - bob, cx + 6, footY - 17 - bob);
      if (unitType === 'guarda_pretoriana' || unitType === 'batalhao_sagrado') {
        ag.addColorStop(0, '#F5DE8F');
        ag.addColorStop(0.5, '#CFA03E');
        ag.addColorStop(1, '#7A571A');
      } else {
        ag.addColorStop(0, faction.metalHi);
        ag.addColorStop(0.5, faction.metal);
        ag.addColorStop(1, faction.metalDark);
      }
      ctx.fillStyle = ag;
      ctx.fillRect(cx - 6, footY - 30 - bob, 12, 13);
      if (unitType === 'guarda_pretoriana') {
        // Muscular bronze-gold cuirass embossing
        ctx.strokeStyle = '#6E4C14';
        ctx.lineWidth = 0.85;
        ctx.beginPath();
        ctx.moveTo(cx - 4.5, footY - 25 - bob);
        ctx.lineTo(cx + 4.5, footY - 25 - bob);
        ctx.moveTo(cx, footY - 29 - bob);
        ctx.lineTo(cx, footY - 20 - bob);
        ctx.stroke();
      } else if (faction.id === 'rome' && unitType === 'legionarios') {
        // Horizontal lorica segmentata bands
        ctx.strokeStyle = '#554E46';
        ctx.lineWidth = 0.8;
        for (const by of [27, 24, 21]) {
          ctx.beginPath();
          ctx.moveTo(cx - 6, footY - by - bob);
          ctx.lineTo(cx + 6, footY - by - bob);
          ctx.stroke();
        }
      } else if (unitType === 'guerreiros_jurados') {
        // Textured Celtic chainmail rings
        ctx.fillStyle = 'rgba(255, 250, 232, 0.35)';
        for (let my = 28; my >= 20; my -= 3) {
          for (let mx = -4; mx <= 3; mx += 3) {
            ctx.fillRect(cx + mx + (my % 2), footY - my - bob, 1.4, 1.4);
          }
        }
      }
      if (faction.id === 'seleucid') {
        // Scale shimmer dots
        ctx.fillStyle = 'rgba(255, 240, 200, 0.35)';
        ctx.fillRect(cx - 4, footY - 27 - bob, 2, 2);
        ctx.fillRect(cx + 1, footY - 24 - bob, 2, 2);
      }
    }
  }

  // Head & culturally distinct helmets
  ctx.fillStyle = '#E3C39C';
  ctx.beginPath();
  ctx.arc(cx, footY - 33.5 - bob, 4.4, 0, Math.PI * 2);
  ctx.fill();

  if (faction.id === 'egypt' && unitType !== 'infantaria_pesada') {
    // Striped linen nemes / headcloth
    ctx.fillStyle = '#247296';
    ctx.beginPath();
    ctx.arc(cx, footY - 35 - bob, 5.1, Math.PI, 0);
    ctx.fill();
    ctx.fillRect(cx - 5.2, footY - 35 - bob, 2.2, 6);
    ctx.fillRect(cx + 3.0, footY - 35 - bob, 2.2, 6);
    ctx.fillStyle = '#E8CA6E';
    ctx.fillRect(cx - 4.8, footY - 35.8 - bob, 9.6, 1.5);
  } else {
    const hg = ctx.createLinearGradient(cx - 5, footY - 39 - bob, cx + 5, footY - 33 - bob);
    if (
      unitType === 'guarda_pretoriana' ||
      unitType === 'batalhao_sagrado' ||
      unitType === 'guerreiros_jurados'
    ) {
      hg.addColorStop(0, '#F7E199');
      hg.addColorStop(1, '#8C641E');
    } else {
      hg.addColorStop(0, faction.metalHi);
      hg.addColorStop(1, faction.metalDark);
    }
    ctx.fillStyle = hg;
    ctx.beginPath();
    ctx.arc(cx, footY - 35 - bob, 5.0, Math.PI, 0);
    ctx.closePath();
    ctx.fill();
    // Cheek guards
    ctx.fillRect(cx + 2.5, footY - 35 - bob, 2.3, unitType === 'batalhao_sagrado' ? 5.2 : 4);
  }

  // Distinctive helmet crests / horns / plumes
  if (unitType === 'guarda_pretoriana') {
    // Tall imperial purple-crimson crest
    ctx.fillStyle = '#8F1940';
    ctx.beginPath();
    ctx.ellipse(cx - 0.5, footY - 42.5 - bob, 7.6, 3.6, -0.06, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#F2CE6B';
    ctx.lineWidth = 0.8;
    ctx.stroke();
  } else if (unitType === 'batalhao_sagrado') {
    // Flowing turquoise-blue Corinthian plume
    ctx.fillStyle = '#2C8BAE';
    ctx.beginPath();
    ctx.ellipse(cx - 1.2, footY - 42 - bob, 6.8, 3.0, -0.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#F2CE6B';
    ctx.lineWidth = 0.8;
    ctx.stroke();
  } else if (unitType === 'guerreiros_jurados') {
    // Iconic golden horned/winged Celtic helmet
    ctx.strokeStyle = '#F5DF96';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(cx - 4, footY - 37.5 - bob);
    ctx.quadraticCurveTo(cx - 11.5, footY - 44.5 - bob, cx - 5.5, footY - 47.5 - bob);
    ctx.moveTo(cx + 4, footY - 37.5 - bob);
    ctx.quadraticCurveTo(cx + 11.5, footY - 44.5 - bob, cx + 5.5, footY - 47.5 - bob);
    ctx.stroke();
  } else if (unitType === 'legionarios') {
    ctx.fillStyle = '#B82121';
    ctx.beginPath();
    ctx.ellipse(cx - 0.5, footY - 41.5 - bob, 6.2, 2.8, -0.08, 0, Math.PI * 2);
    ctx.fill();
  } else if (faction.id === 'gaul' && unitType === 'infantaria_pesada') {
    // Celtic winged/horned bronze helmet
    ctx.strokeStyle = '#EDE4CE';
    ctx.lineWidth = 2.0;
    ctx.beginPath();
    ctx.moveTo(cx - 4, footY - 37 - bob);
    ctx.quadraticCurveTo(cx - 9, footY - 43 - bob, cx - 5, footY - 45 - bob);
    ctx.moveTo(cx + 4, footY - 37 - bob);
    ctx.quadraticCurveTo(cx + 9, footY - 43 - bob, cx + 5, footY - 45 - bob);
    ctx.stroke();
  } else if (unitType === 'infantaria_pesada' || (faction.id === 'macedon' && unitType === 'lanceiros')) {
    ctx.fillStyle = faction.id === 'macedon' ? '#7D4EB0' : faction.secondary;
    ctx.beginPath();
    ctx.ellipse(cx - 0.5, footY - 41 - bob, 5.2, 2.4, -0.1, 0, Math.PI * 2);
    ctx.fill();
  }

  // === TESTUDO (Interlocked Shield Roof & Wall!) ===
  if (pose === 'testudo') {
    const isPraet = unitType === 'guarda_pretoriana';
    const isSacred = unitType === 'batalhao_sagrado';
    const sg = ctx.createLinearGradient(cx - 11, footY - 31, cx + 11, footY - 8);
    if (isPraet) {
      sg.addColorStop(0, '#9E1F46');
      sg.addColorStop(0.5, '#6C1333');
      sg.addColorStop(1, '#3D091D');
    } else if (isSacred) {
      sg.addColorStop(0, '#FFFFFF');
      sg.addColorStop(0.6, '#E8DFCA');
      sg.addColorStop(1, '#C9BE9F');
    } else {
      sg.addColorStop(0, '#BC2E2E');
      sg.addColorStop(0.5, faction.primary);
      sg.addColorStop(1, faction.primaryDark);
    }
    ctx.fillStyle = sg;
    ctx.strokeStyle = isPraet || isSacred ? '#F2CE6B' : faction.shieldRim;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.roundRect(cx - 11, footY - 29, 22, 20, 2);
    ctx.fill();
    ctx.stroke();
    drawShieldEmblem(ctx, faction, cx, footY - 19, 0.95);
    // Overhead overlapping roof shield
    const tg = ctx.createLinearGradient(cx - 12, footY - 41, cx + 12, footY - 30);
    tg.addColorStop(0, isPraet ? '#F5DA82' : faction.metalHi);
    tg.addColorStop(0.3, isPraet ? '#7D173A' : isSacred ? '#F2EEE2' : faction.primary);
    tg.addColorStop(1, isPraet ? '#3D091D' : isSacred ? '#C9BE9F' : faction.primaryDark);
    ctx.fillStyle = tg;
    ctx.beginPath();
    ctx.moveTo(cx - 13, footY - 30);
    ctx.lineTo(cx + 13, footY - 30);
    ctx.lineTo(cx + 10.5, footY - 40);
    ctx.lineTo(cx - 10.5, footY - 40);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    return;
  }

  // === WEAPONS ===
  if (unitType === 'arqueiros') {
    const drawBack = isWindup ? -4.5 : isStrike ? 1 : -1;
    // Quiver on back
    ctx.fillStyle = '#5B3A1D';
    ctx.fillRect(cx - 8, footY - 31 - bob, 4, 12);
    ctx.strokeStyle = '#754C24';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.arc(cx + 6.5, footY - 24 - bob, 11, -Math.PI * 0.45, Math.PI * 0.45);
    ctx.stroke();
    ctx.strokeStyle = '#F2E7CE';
    ctx.lineWidth = 0.9;
    ctx.beginPath();
    ctx.moveTo(cx + 8.5, footY - 35 - bob);
    ctx.lineTo(cx + 8.5 + drawBack, footY - 24 - bob);
    ctx.lineTo(cx + 8.5, footY - 13 - bob);
    ctx.stroke();
    if (isWindup) {
      // Drawn arrow ready to fire
      ctx.strokeStyle = '#EFE9DC';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(cx + 4.5, footY - 24 - bob);
      ctx.lineTo(cx + 19, footY - 24 - bob);
      ctx.stroke();
    }
    return;
  }

  if (isSpear) {
    // Macedonian Sarissa (ultra-long angled pike!), Sacred Band hoplite spear, or regular spear
    const isSarissa = faction.id === 'macedon';
    const isSacred = unitType === 'batalhao_sagrado';
    const len = isSarissa ? 33 : isSacred ? 27 : 22;
    const tipY = isStrike ? footY - 25 : isWindup ? footY - 34 : isSarissa ? footY - 36 : footY - 40;
    ctx.strokeStyle = '#5E3D1E';
    ctx.lineWidth = isSarissa || isSacred ? 2.1 : 1.9;
    ctx.beginPath();
    ctx.moveTo(cx - 9, footY - 18 - bob);
    ctx.lineTo(cx + len + lunge, tipY - bob);
    ctx.stroke();
    // Iron leaf spearhead
    ctx.fillStyle = isSacred ? '#F5DE8F' : '#F2EDE2';
    ctx.beginPath();
    ctx.moveTo(cx + len + lunge, tipY - bob);
    ctx.lineTo(cx + len + 5 + lunge, tipY - bob + (isStrike ? 1 : -2));
    ctx.lineTo(cx + len - 1 + lunge, tipY - bob + 3.2);
    ctx.closePath();
    ctx.fill();
  } else if (unitType === 'auxiliares') {
    // Thrown javelin / pilum
    ctx.strokeStyle = '#6B4622';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(cx - 2, footY - 24 - bob);
    ctx.lineTo(cx + 16 + lunge, isStrike ? footY - 28 - bob : footY - 36 - bob);
    ctx.stroke();
    ctx.fillStyle = '#ECE6DA';
    ctx.beginPath();
    ctx.arc(cx + 16 + lunge, isStrike ? footY - 28 - bob : footY - 36 - bob, 1.8, 0, Math.PI * 2);
    ctx.fill();
  } else if (
    (unitType === 'legionarios' || unitType === 'guarda_pretoriana') &&
    (pose === 'march0' || pose === 'march2')
  ) {
    // Roman legionary / Praetorian carrying pilum on march!
    ctx.strokeStyle = '#6B4622';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(cx + 6, footY - 8 - bob);
    ctx.lineTo(cx + 9, footY - 41 - bob);
    ctx.stroke();
    ctx.fillStyle = unitType === 'guarda_pretoriana' ? '#F5DE8F' : '#EAE4D8';
    ctx.fillRect(cx + 8.3, footY - 47 - bob, 1.5, 6);
  } else {
    // Sword / Khopesh / Gladius / Broad Celtic blade
    ctx.strokeStyle =
      faction.id === 'egypt' || unitType === 'guarda_pretoriana' ? '#F2DF98' : '#ECE8DF';
    ctx.lineWidth = unitType === 'guerreiros_jurados' ? 3.0 : faction.id === 'gaul' ? 2.6 : 2.3;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(cx + 4.5, footY - 22 - bob);
    ctx.lineTo(
      cx + (unitType === 'guerreiros_jurados' ? (isStrike ? 20 : isWindup ? 10 : 16) : isStrike ? 17 : isWindup ? 9 : 13),
      isStrike ? footY - 24 - bob : isWindup ? footY - 39 - bob : footY - 34 - bob,
    );
    ctx.stroke();
  }

  // Distinct faction shield
  drawFactionShield(ctx, faction, unitType, cx + 4.5, footY - 19 - bob, isSpear ? 0.92 : 1.0);
}

function drawOfficerFigure(
  ctx: CanvasRenderingContext2D,
  faction: FactionPalette,
  frame: 0 | 1,
  w: number,
  h: number,
): void {
  const cx = w * 0.5;
  const footY = h - 8;
  const bob = frame === 1 ? 1.5 : 0;

  ctx.fillStyle = 'rgba(16, 11, 7, 0.42)';
  ctx.beginPath();
  ctx.ellipse(cx, footY + 1.5, 13, 5.5, 0, 0, Math.PI * 2);
  ctx.fill();

  // Flowing royal cape
  ctx.fillStyle = faction.id === 'rome' ? '#A31B1B' : faction.cloak;
  ctx.beginPath();
  ctx.moveTo(cx - 5, footY - 33 - bob);
  ctx.lineTo(cx - 17, footY - 12 - bob);
  ctx.lineTo(cx + 3, footY - 12 - bob);
  ctx.closePath();
  ctx.fill();

  // Legs
  ctx.strokeStyle = '#3B2616';
  ctx.lineWidth = 3.1;
  ctx.beginPath();
  ctx.moveTo(cx - 3.5, footY - 14 - bob);
  ctx.lineTo(cx - 4.5, footY + 0.5);
  ctx.moveTo(cx + 3.5, footY - 14 - bob);
  ctx.lineTo(cx + 4.5, footY + 0.5);
  ctx.stroke();

  // Gilded cuirass with phalerae medallions
  const cg = ctx.createLinearGradient(cx - 7, footY - 33 - bob, cx + 7, footY - 16 - bob);
  cg.addColorStop(0, '#F5E7C4');
  cg.addColorStop(0.5, faction.metal);
  cg.addColorStop(1, faction.metalDark);
  ctx.fillStyle = cg;
  ctx.fillRect(cx - 7, footY - 33 - bob, 14, 17);
  ctx.strokeStyle = faction.secondary;
  ctx.lineWidth = 1.2;
  ctx.strokeRect(cx - 7, footY - 33 - bob, 14, 17);
  ctx.fillStyle = faction.secondary;
  ctx.beginPath();
  ctx.arc(cx - 2.5, footY - 26 - bob, 1.8, 0, Math.PI * 2);
  ctx.arc(cx + 2.5, footY - 26 - bob, 1.8, 0, Math.PI * 2);
  ctx.fill();

  // Head & helmet
  ctx.fillStyle = '#E5C49B';
  ctx.beginPath();
  ctx.arc(cx, footY - 37 - bob, 4.7, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#D9B85B';
  ctx.beginPath();
  ctx.arc(cx, footY - 39 - bob, 5.4, Math.PI, 0);
  ctx.fill();

  // Iconic transverse crest for Rome Centurion / tall crest for others
  if (faction.id === 'rome') {
    ctx.fillStyle = '#C82222';
    ctx.beginPath();
    ctx.ellipse(cx, footY - 45.5 - bob, 9.5, 3.6, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#6E0F0F';
    ctx.lineWidth = 1;
    ctx.stroke();
  } else {
    ctx.fillStyle = faction.primary;
    ctx.beginPath();
    ctx.ellipse(cx - 1, footY - 46 - bob, 7.2, 3.8, -0.18, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = faction.secondary;
    ctx.lineWidth = 1;
    ctx.stroke();
  }

  // Raised command blade / vine staff
  ctx.strokeStyle = '#F2EDE0';
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.moveTo(cx + 6, footY - 25 - bob);
  ctx.lineTo(cx + (frame === 0 ? 15 : 19), footY - (frame === 0 ? 46 : 41) - bob);
  ctx.stroke();
  drawFactionShield(ctx, faction, 'legionarios', cx - 6, footY - 20 - bob, 0.72);
}

function drawBanner(
  ctx: CanvasRenderingContext2D,
  faction: FactionPalette,
  frame: 0 | 1 | 2 | 3,
  _w: number,
  h: number,
): void {
  const mastX = 12;
  const wave = Math.sin((frame / 4) * Math.PI * 2) * 3.8;
  const footY = h - 7;

  // Standard Bearer (Signifer) standing at the base of the mast!
  ctx.fillStyle = 'rgba(16, 11, 7, 0.36)';
  ctx.beginPath();
  ctx.ellipse(mastX + 1, footY + 1, 9, 4, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = faction.tunic;
  ctx.fillRect(mastX - 4.5, footY - 22, 9, 14);
  ctx.fillStyle = '#E0C09B';
  ctx.beginPath();
  ctx.arc(mastX, footY - 25.5, 3.5, 0, Math.PI * 2);
  ctx.fill();
  // Roman wolf-skin pelt / cultural headpiece
  ctx.fillStyle = faction.id === 'rome' ? '#8E7354' : faction.metal;
  ctx.beginPath();
  ctx.arc(mastX, footY - 27, 4.2, Math.PI, 0);
  ctx.fill();

  // Golden standard mast
  ctx.strokeStyle = '#DFBA50';
  ctx.lineWidth = 2.8;
  ctx.beginPath();
  ctx.moveTo(mastX, footY - 2);
  ctx.lineTo(mastX, 11);
  ctx.stroke();

  // Decorative crosspiece discs (phalerae)
  ctx.fillStyle = '#E6C45A';
  ctx.beginPath();
  ctx.arc(mastX, 39, 3.0, 0, Math.PI * 2);
  ctx.fill();

  // Waving cloth banner
  const fg = ctx.createLinearGradient(mastX, 15, mastX + 34, 34);
  fg.addColorStop(0, faction.primary);
  fg.addColorStop(1, faction.primaryDark);
  ctx.fillStyle = fg;
  ctx.strokeStyle = faction.secondary;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(mastX + 1.5, 16);
  ctx.quadraticCurveTo(mastX + 16, 14 + wave * 0.55, mastX + 32, 17 + wave);
  ctx.lineTo(mastX + 26, 26 + wave * 0.5);
  ctx.lineTo(mastX + 32, 35 + wave);
  ctx.quadraticCurveTo(mastX + 16, 33 + wave * 0.55, mastX + 1.5, 33);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Top finial + cultural emblem on banner
  ctx.fillStyle = '#EBC860';
  if (faction.id === 'rome') {
    // Golden Aquila wings at top
    ctx.beginPath();
    ctx.moveTo(mastX - 7, 11);
    ctx.lineTo(mastX, 5);
    ctx.lineTo(mastX + 7, 11);
    ctx.lineTo(mastX, 14);
    ctx.closePath();
    ctx.fill();
    // SPQR bar
    ctx.fillRect(mastX + 8, 22.5 + wave * 0.2, 12, 3.5);
  } else if (faction.id === 'gaul') {
    // Bronze boar finial
    ctx.fillRect(mastX - 5, 7, 10, 4.5);
    drawShieldEmblem(ctx, faction, mastX + 14, 25 + wave * 0.35, 0.9);
  } else {
    ctx.beginPath();
    ctx.arc(mastX, 9, 3.8, 0, Math.PI * 2);
    ctx.fill();
    drawShieldEmblem(ctx, faction, mastX + 14, 25.5 + wave * 0.35, 1.05);
  }
}

function drawBattleTree(
  ctx: CanvasRenderingContext2D,
  kind: 'cypress' | 'pine' | 'oak' | 'olive' | 'palm',
  w: number,
  h: number,
): void {
  const cx = w / 2;
  const by = h - 12;

  ctx.fillStyle = 'rgba(18, 20, 10, 0.34)';
  ctx.beginPath();
  ctx.ellipse(cx + 12, by + 3, kind === 'cypress' ? 18 : 30, 11, 0.2, 0, Math.PI * 2);
  ctx.fill();

  if (kind === 'palm') {
    // Curved ringed desert date palm trunk
    ctx.strokeStyle = '#755331';
    ctx.lineWidth = 9;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(cx - 2, by);
    ctx.quadraticCurveTo(cx - 12, by - 36, cx + 4, by - 68);
    ctx.stroke();
    ctx.strokeStyle = '#9D7549';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(cx - 2, by - 4);
    ctx.quadraticCurveTo(cx - 10, by - 36, cx + 3, by - 66);
    ctx.stroke();
    // Fanned date palm fronds
    const crownX = cx + 4;
    const crownY = by - 69;
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2 + 0.15;
      const fx = crownX + Math.cos(a) * 32;
      const fy = crownY + Math.sin(a) * 18 + (Math.sin(a) > 0 ? 8 : -2);
      ctx.strokeStyle = i % 2 === 0 ? '#4D7330' : '#6A8E3D';
      ctx.lineWidth = 5.5;
      ctx.beginPath();
      ctx.moveTo(crownX, crownY);
      ctx.quadraticCurveTo((crownX + fx) / 2, crownY - 9, fx, fy);
      ctx.stroke();
    }
    return;
  }

  ctx.fillStyle = '#4B331D';
  ctx.fillRect(cx - 4.5, by - 24, 9, 25);

  if (kind === 'olive') {
    // Gnarled silvery-green Mediterranean olive tree
    ctx.strokeStyle = '#5B432C';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(cx, by - 20);
    ctx.lineTo(cx - 10, by - 38);
    ctx.moveTo(cx, by - 22);
    ctx.lineTo(cx + 12, by - 39);
    ctx.stroke();
    const blobs = [
      [cx - 15, by - 42, 18, '#556B45'],
      [cx + 14, by - 41, 17, '#5C744A'],
      [cx, by - 51, 22, '#738C5C'],
      [cx - 6, by - 57, 13, '#8FA576'],
    ] as const;
    for (const [bx, by2, r, col] of blobs) {
      ctx.fillStyle = col;
      ctx.beginPath();
      ctx.arc(bx, by2, r, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (kind === 'cypress') {
    const g = ctx.createLinearGradient(cx - 14, by - 80, cx + 14, by);
    g.addColorStop(0, '#6A8F41');
    g.addColorStop(0.5, '#355422');
    g.addColorStop(1, '#1B2D12');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.ellipse(cx, by - 48, 15, 38, 0, 0, Math.PI * 2);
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
  if (unitType === 'elefantes_guerra') return { w: 82, h: 68 };
  if (unitType === 'carros_guerra') return { w: 78, h: 60 };
  if (unitType === 'maquinas_cerco') return { w: 76, h: 62 };
  if (
    unitType === 'cavalaria' ||
    unitType === 'companheiros_reais' ||
    unitType === 'catafractarios'
  ) {
    return { w: 64, h: 56 };
  }
  if (unitType === 'lanceiros' || unitType === 'batalhao_sagrado') return { w: 60, h: 56 };
  return { w: 48, h: 54 };
}

export function getUnitAnchorX(unitType: UnitTypeId, facingRight: boolean): number {
  const { w } = getUnitFrameSize(unitType);
  if (unitType === 'lanceiros' || unitType === 'batalhao_sagrado') {
    return facingRight ? w * 0.38 : w * 0.62;
  }
  return w * 0.5;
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

export function getOfficerFrameName(
  factionId: FactionId,
  frame: 0 | 1,
  facingRight: boolean,
): string {
  return `officer_${factionId}_${frame}_${facingRight ? 'R' : 'L'}`;
}

export function getBannerFrameName(factionId: FactionId, frame: 0 | 1 | 2 | 3): string {
  return `banner_${factionId}_${frame}`;
}

export function registerBattleSprites(scene: Phaser.Scene): void {
  if (scene.textures.exists(BATTLE_ATLAS_KEY)) return;

  interface Entry {
    name: string;
    w: number;
    h: number;
    draw: (ctx: CanvasRenderingContext2D, w: number, h: number) => void;
  }

  const entries: Entry[] = [];

  for (const fac of FACTIONS) {
    for (const ut of UNIT_TYPES) {
      if (!UNIT_BY_ID[ut]?.factions.includes(fac.id)) continue;
      const { w, h } = getUnitFrameSize(ut);
      const poses: PoseId[] =
        ut === 'cavalaria' ||
        ut === 'companheiros_reais' ||
        ut === 'carros_guerra' ||
        ut === 'catafractarios' ||
        ut === 'elefantes_guerra' ||
        ut === 'maquinas_cerco' ||
        ut === 'arqueiros'
          ? ['march0', 'march1', 'march2', 'march3', 'fight0', 'fight1', 'fallen']
          : ['march0', 'march1', 'march2', 'march3', 'fight0', 'fight1', 'testudo', 'fallen'];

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

    // Cohort Officer (Centurion / Strategos / Warlord)
    for (const frame of [0, 1] as const) {
      for (const right of [true, false]) {
        entries.push({
          name: getOfficerFrameName(fac.id, frame, right),
          w: 52,
          h: 58,
          draw: (ctx, cw, ch) => {
            ctx.save();
            if (!right) {
              ctx.translate(cw, 0);
              ctx.scale(-1, 1);
            }
            drawOfficerFigure(ctx, fac, frame, cw, ch);
            ctx.restore();
          },
        });
      }
    }

    // 4-frame waving banner + Signifer
    for (const frame of [0, 1, 2, 3] as const) {
      entries.push({
        name: getBannerFrameName(fac.id, frame),
        w: 52,
        h: 68,
        draw: (ctx, cw, ch) => drawBanner(ctx, fac, frame, cw, ch),
      });
    }
  }

  // Projectiles: arrows, javelins, stones
  for (const right of [true, false]) {
    entries.push({
      name: right ? 'arrow_R' : 'arrow_L',
      w: 22,
      h: 8,
      draw: (ctx) => {
        ctx.save();
        if (!right) {
          ctx.translate(22, 0);
          ctx.scale(-1, 1);
        }
        ctx.strokeStyle = 'rgba(255, 244, 214, 0.42)';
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
      name: right ? 'javelin_R' : 'javelin_L',
      w: 26,
      h: 8,
      draw: (ctx) => {
        ctx.save();
        if (!right) {
          ctx.translate(26, 0);
          ctx.scale(-1, 1);
        }
        ctx.strokeStyle = 'rgba(255, 236, 190, 0.32)';
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.moveTo(0, 4);
        ctx.lineTo(12, 4);
        ctx.stroke();
        ctx.strokeStyle = '#734B24';
        ctx.lineWidth = 2.0;
        ctx.beginPath();
        ctx.moveTo(3, 4);
        ctx.lineTo(18, 4);
        ctx.stroke();
        ctx.fillStyle = '#F2EEE2';
        ctx.beginPath();
        ctx.moveTo(25, 4);
        ctx.lineTo(17, 1.5);
        ctx.lineTo(17, 6.5);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      },
    });

    entries.push({
      name: right ? 'slash_R' : 'slash_L',
      w: 24,
      h: 22,
      draw: (ctx) => {
        ctx.save();
        if (!right) {
          ctx.translate(24, 0);
          ctx.scale(-1, 1);
        }
        ctx.strokeStyle = 'rgba(255, 250, 224, 0.92)';
        ctx.lineWidth = 2.6;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.arc(4, 11, 14, -Math.PI * 0.42, Math.PI * 0.38);
        ctx.stroke();
        ctx.strokeStyle = 'rgba(245, 198, 92, 0.65)';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.arc(6, 11, 12, -Math.PI * 0.36, Math.PI * 0.34);
        ctx.stroke();
        ctx.restore();
      },
    });
  }

  entries.push({
    name: 'stone',
    w: 16,
    h: 16,
    draw: (ctx) => {
      const g = ctx.createRadialGradient(6, 5, 1, 8, 8, 7);
      g.addColorStop(0, '#EFE6D2');
      g.addColorStop(1, '#5E564B');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(8, 8, 7, 0, Math.PI * 2);
      ctx.fill();
    },
  });

  // VFX particles (standard dust, desert sand dust, spark, leaf, crater)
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
    name: 'dust_sand',
    w: 24,
    h: 24,
    draw: (ctx) => {
      const g = ctx.createRadialGradient(12, 12, 1, 12, 12, 11);
      g.addColorStop(0, 'rgba(245, 216, 150, 0.88)');
      g.addColorStop(0.55, 'rgba(214, 170, 102, 0.46)');
      g.addColorStop(1, 'rgba(186, 140, 74, 0)');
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

  // Biome battlefield trees
  for (const kind of ['cypress', 'pine', 'oak', 'olive', 'palm'] as const) {
    entries.push({
      name: `battle_tree_${kind}`,
      w: 96,
      h: kind === 'palm' ? 104 : 96,
      draw: (ctx, cw, ch) => drawBattleTree(ctx, kind, cw, ch),
    });
  }

  // Sort by descending height for compact shelf-packing into a single 2048px WebGL CanvasTexture
  entries.sort((a, b) => b.h - a.h || b.w - a.w);

  const atlasW = 2048;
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
  if (atlasH > 2048) {
    console.warn(`[battleSpriteFactory] Atlas height ${atlasH} exceeds 2048px WebGL guideline`);
  }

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
