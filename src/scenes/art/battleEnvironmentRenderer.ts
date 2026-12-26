import Phaser from 'phaser';
import type { BattleEnvironmentThemeId, BattleState, Vec2 } from '@/core/types';

export const BATTLE_ENV_PROPS_KEY = 'battle_env_props';

export type EnvPropName =
  | 'env_palm'
  | 'env_olive'
  | 'env_cypress'
  | 'env_pine'
  | 'env_oak'
  | 'env_acacia'
  | 'env_papyrus'
  | 'env_reeds'
  | 'env_scrub'
  | 'env_obelisk'
  | 'env_egypt_ruin'
  | 'env_greek_ruin'
  | 'env_palisade'
  | 'env_watchtower'
  | 'env_menhir'
  | 'env_camp_tent'
  | 'env_wheat_sheaf';

export interface SwayingPropRef {
  sprite: Phaser.GameObjects.Image;
  phase: number;
}

export interface BattleThemeMeta {
  id: BattleEnvironmentThemeId;
  textureKey: string;
  bgColor: string;
  borderColor: number;
  roadColor: number;
  roadAlpha: number;
  speckColor: number;
  hillShadow: number;
  hillMid: number;
  hillHi: number;
  hillStrata: number;
  rockShadow: number;
  rockBase: number;
  rockDark: number;
  rockHi: number;
  bankOuter: number;
  bankInner: number;
  waterDeep: number;
  waterMid: number;
  waterHighlight: number;
  fordSand: number;
  fordStone: number;
  dustKind: 'dust' | 'dust_sand';
  cloudAlpha: number;
  sunTint: number;
  sunAlpha: number;
  minimapBg: string;
  minimapHill: string;
  minimapForest: string;
  minimapRiver: string;
  forestPalette: EnvPropName[];
  riverBankProps: EnvPropName[];
}

export const ALL_BATTLE_ENV_THEMES: BattleEnvironmentThemeId[] = [
  'tuscan_lakeshore',
  'apulia_plains',
  'tunisia_steppe',
  'nile_delta',
  'greek_highlands',
  'anatolia_valley',
  'macedon_foothills',
  'gallic_siege',
  'northern_forest',
];

export const BATTLE_THEME_META: Record<BattleEnvironmentThemeId, BattleThemeMeta> = {
  tuscan_lakeshore: {
    id: 'tuscan_lakeshore',
    textureKey: 'terrain_tuscan_lakeshore',
    bgColor: '#253028',
    borderColor: 0xc9b46c,
    roadColor: 0xc9be9e,
    roadAlpha: 0.28,
    speckColor: 0x3b4228,
    hillShadow: 0x1c2416,
    hillMid: 0x56643a,
    hillHi: 0x8d975d,
    hillStrata: 0x3f4929,
    rockShadow: 0x1c1c16,
    rockBase: 0x706e5e,
    rockDark: 0x4b4a3e,
    rockHi: 0xa29e88,
    bankOuter: 0x5e5638,
    bankInner: 0x3a472b,
    waterDeep: 0x1f4354,
    waterMid: 0x396c82,
    waterHighlight: 0xcce6ef,
    fordSand: 0xb1a074,
    fordStone: 0xd0c6a4,
    dustKind: 'dust',
    cloudAlpha: 0.28,
    sunTint: 0xdfe8ec,
    sunAlpha: 0.04,
    minimapBg: '#3e4d30',
    minimapHill: 'rgba(138, 152, 92, 0.50)',
    minimapForest: '#1d2d18',
    minimapRiver: '#2f657c',
    forestPalette: ['env_cypress', 'env_olive', 'env_cypress', 'env_oak', 'env_reeds'],
    riverBankProps: ['env_reeds', 'env_scrub'],
  },
  apulia_plains: {
    id: 'apulia_plains',
    textureKey: 'terrain_apulia_plains',
    bgColor: '#483a22',
    borderColor: 0xd9b355,
    roadColor: 0xc9ad72,
    roadAlpha: 0.20,
    speckColor: 0x7c6132,
    hillShadow: 0x3d2e17,
    hillMid: 0xc2a15a,
    hillHi: 0xe8ce88,
    hillStrata: 0x997942,
    rockShadow: 0x261e12,
    rockBase: 0x8e7c5f,
    rockDark: 0x62543d,
    rockHi: 0xc4b08b,
    bankOuter: 0x7c8442,
    bankInner: 0x4b632d,
    waterDeep: 0x1e5361,
    waterMid: 0x3a8592,
    waterHighlight: 0xcfeef0,
    fordSand: 0xccb072,
    fordStone: 0xe0cea0,
    dustKind: 'dust_sand',
    cloudAlpha: 0.22,
    sunTint: 0xffe49c,
    sunAlpha: 0.05,
    minimapBg: '#6b5930',
    minimapHill: 'rgba(218, 188, 108, 0.52)',
    minimapForest: '#334621',
    minimapRiver: '#2a7786',
    forestPalette: ['env_olive', 'env_olive', 'env_cypress', 'env_scrub'],
    riverBankProps: ['env_reeds', 'env_olive'],
  },
  tunisia_steppe: {
    id: 'tunisia_steppe',
    textureKey: 'terrain_tunisia_steppe',
    bgColor: '#4e2e1a',
    borderColor: 0xe0a856,
    roadColor: 0xc98c54,
    roadAlpha: 0.16,
    speckColor: 0x7e4826,
    hillShadow: 0x3b1f10,
    hillMid: 0xbe7b46,
    hillHi: 0xe4b072,
    hillStrata: 0x8e532b,
    rockShadow: 0x2c170b,
    rockBase: 0x9b643b,
    rockDark: 0x663d20,
    rockHi: 0xd09866,
    bankOuter: 0xa46c3e,
    bankInner: 0x7e5430,
    waterDeep: 0x34616c,
    waterMid: 0x528894,
    waterHighlight: 0xd4eaee,
    fordSand: 0xc69058,
    fordStone: 0xdfb27c,
    dustKind: 'dust_sand',
    cloudAlpha: 0.14,
    sunTint: 0xffc882,
    sunAlpha: 0.065,
    minimapBg: '#8a5530',
    minimapHill: 'rgba(226, 174, 110, 0.52)',
    minimapForest: '#584a28',
    minimapRiver: '#3a7b88',
    forestPalette: ['env_acacia', 'env_scrub', 'env_acacia', 'env_scrub'],
    riverBankProps: ['env_scrub', 'env_acacia'],
  },
  nile_delta: {
    id: 'nile_delta',
    textureKey: 'terrain_nile_delta',
    bgColor: '#2d3f22',
    borderColor: 0xe2c45e,
    roadColor: 0xb09f6c,
    roadAlpha: 0.16,
    speckColor: 0x3b4822,
    hillShadow: 0x222e15,
    hillMid: 0x8c8a48,
    hillHi: 0xd2c276,
    hillStrata: 0x5e6430,
    rockShadow: 0x241d11,
    rockBase: 0xaa9260,
    rockDark: 0x74623d,
    rockHi: 0xdbc68e,
    bankOuter: 0x3a4923,
    bankInner: 0x2b5a27,
    waterDeep: 0x155d6e,
    waterMid: 0x2da1ad,
    waterHighlight: 0xd6f6f7,
    fordSand: 0xc8b272,
    fordStone: 0xe2d29e,
    dustKind: 'dust_sand',
    cloudAlpha: 0.16,
    sunTint: 0xffe8a6,
    sunAlpha: 0.05,
    minimapBg: '#4c6d32',
    minimapHill: 'rgba(218, 198, 122, 0.50)',
    minimapForest: '#244e1e',
    minimapRiver: '#1f8f9e',
    forestPalette: ['env_palm', 'env_palm', 'env_papyrus', 'env_palm'],
    riverBankProps: ['env_papyrus', 'env_papyrus', 'env_palm'],
  },
  greek_highlands: {
    id: 'greek_highlands',
    textureKey: 'terrain_greek_highlands',
    bgColor: '#363834',
    borderColor: 0xc8c096,
    roadColor: 0xaba898,
    roadAlpha: 0.22,
    speckColor: 0x4f524a,
    hillShadow: 0x272a26,
    hillMid: 0x8e9086,
    hillHi: 0xc8c6b8,
    hillStrata: 0x62665e,
    rockShadow: 0x222523,
    rockBase: 0x8e918a,
    rockDark: 0x5c5f5a,
    rockHi: 0xc8cac2,
    bankOuter: 0x6e7360,
    bankInner: 0x485042,
    waterDeep: 0x244c62,
    waterMid: 0x447c96,
    waterHighlight: 0xd8eef7,
    fordSand: 0xb0aea0,
    fordStone: 0xd0cec2,
    dustKind: 'dust',
    cloudAlpha: 0.30,
    sunTint: 0xe4e8ec,
    sunAlpha: 0.035,
    minimapBg: '#5e6058',
    minimapHill: 'rgba(202, 200, 186, 0.56)',
    minimapForest: '#394233',
    minimapRiver: '#386e88',
    forestPalette: ['env_olive', 'env_scrub', 'env_cypress', 'env_scrub'],
    riverBankProps: ['env_reeds', 'env_scrub'],
  },
  anatolia_valley: {
    id: 'anatolia_valley',
    textureKey: 'terrain_anatolia_valley',
    bgColor: '#29261e',
    borderColor: 0xb29852,
    roadColor: 0x635038,
    roadAlpha: 0.26,
    speckColor: 0x383222,
    hillShadow: 0x1b1912,
    hillMid: 0x686042,
    hillHi: 0x998e62,
    hillStrata: 0x47412d,
    rockShadow: 0x1a1712,
    rockBase: 0x696052,
    rockDark: 0x433c32,
    rockHi: 0x968b78,
    bankOuter: 0x493b2a,
    bankInner: 0x364228,
    waterDeep: 0x1f3a48,
    waterMid: 0x3a6174,
    waterHighlight: 0xc2dce8,
    fordSand: 0x7e6d50,
    fordStone: 0x9e9074,
    dustKind: 'dust',
    cloudAlpha: 0.36,
    sunTint: 0xcfdbe6,
    sunAlpha: 0.025,
    minimapBg: '#443f2d',
    minimapHill: 'rgba(134, 126, 86, 0.48)',
    minimapForest: '#242e1c',
    minimapRiver: '#2e5566',
    forestPalette: ['env_cypress', 'env_olive', 'env_reeds', 'env_scrub'],
    riverBankProps: ['env_reeds', 'env_reeds', 'env_scrub'],
  },
  macedon_foothills: {
    id: 'macedon_foothills',
    textureKey: 'terrain_macedon_foothills',
    bgColor: '#3e3020',
    borderColor: 0xd4aa52,
    roadColor: 0xb69564,
    roadAlpha: 0.18,
    speckColor: 0x684e34,
    hillShadow: 0x2c2015,
    hillMid: 0xa68452,
    hillHi: 0xd8b87a,
    hillStrata: 0x7a5c44,
    rockShadow: 0x241913,
    rockBase: 0x866854,
    rockDark: 0x564134,
    rockHi: 0xb8967c,
    bankOuter: 0x74623c,
    bankInner: 0x4a5530,
    waterDeep: 0x214a5c,
    waterMid: 0x3b768c,
    waterHighlight: 0xd0e9f2,
    fordSand: 0xb2986a,
    fordStone: 0xcfc098,
    dustKind: 'dust_sand',
    cloudAlpha: 0.24,
    sunTint: 0xffd896,
    sunAlpha: 0.048,
    minimapBg: '#6c5636',
    minimapHill: 'rgba(202, 166, 108, 0.54)',
    minimapForest: '#333f22',
    minimapRiver: '#2f6a80',
    forestPalette: ['env_cypress', 'env_olive', 'env_scrub', 'env_cypress'],
    riverBankProps: ['env_reeds', 'env_olive'],
  },
  gallic_siege: {
    id: 'gallic_siege',
    textureKey: 'terrain_gallic_siege',
    bgColor: '#1f2618',
    borderColor: 0xb5954b,
    roadColor: 0x614930,
    roadAlpha: 0.30,
    speckColor: 0x2b361e,
    hillShadow: 0x141b10,
    hillMid: 0x4c6232,
    hillHi: 0x7b9252,
    hillStrata: 0x384624,
    rockShadow: 0x181915,
    rockBase: 0x62665c,
    rockDark: 0x3f423b,
    rockHi: 0x8e9284,
    bankOuter: 0x4e402c,
    bankInner: 0x2d4122,
    waterDeep: 0x1c3d4a,
    waterMid: 0x356474,
    waterHighlight: 0xc0dce6,
    fordSand: 0x7e6d4e,
    fordStone: 0xa29678,
    dustKind: 'dust',
    cloudAlpha: 0.34,
    sunTint: 0xd0deea,
    sunAlpha: 0.025,
    minimapBg: '#2e3e22',
    minimapHill: 'rgba(118, 140, 82, 0.48)',
    minimapForest: '#182814',
    minimapRiver: '#2c5868',
    forestPalette: ['env_pine', 'env_oak', 'env_pine', 'env_oak'],
    riverBankProps: ['env_reeds', 'env_scrub'],
  },
  northern_forest: {
    id: 'northern_forest',
    textureKey: 'terrain_northern_forest',
    bgColor: '#1e2818',
    borderColor: 0xb89a4e,
    roadColor: 0x745d40,
    roadAlpha: 0.22,
    speckColor: 0x29391f,
    hillShadow: 0x151e10,
    hillMid: 0x526b36,
    hillHi: 0x829c56,
    hillStrata: 0x394b26,
    rockShadow: 0x181a16,
    rockBase: 0x65695e,
    rockDark: 0x41443c,
    rockHi: 0x909586,
    bankOuter: 0x4e4830,
    bankInner: 0x2f4724,
    waterDeep: 0x1c3f4e,
    waterMid: 0x34697c,
    waterHighlight: 0xc5e1ec,
    fordSand: 0x867658,
    fordStone: 0xa89b7e,
    dustKind: 'dust',
    cloudAlpha: 0.32,
    sunTint: 0xd8e4ee,
    sunAlpha: 0.025,
    minimapBg: '#2e4222',
    minimapHill: 'rgba(128, 152, 86, 0.48)',
    minimapForest: '#182b15',
    minimapRiver: '#2b5e72',
    forestPalette: ['env_pine', 'env_oak', 'env_oak', 'env_pine'],
    riverBankProps: ['env_reeds', 'env_scrub'],
  },
};

export function resolveBattleEnvironmentTheme(
  battle?: Pick<BattleState, 'environmentTheme' | 'biome' | 'terrain'> | null,
): BattleEnvironmentThemeId {
  if (battle?.environmentTheme && BATTLE_THEME_META[battle.environmentTheme]) {
    return battle.environmentTheme;
  }
  if (battle?.biome === 'arid') return 'tunisia_steppe';
  if (battle?.biome === 'forest' || battle?.terrain === 'floresta') return 'northern_forest';
  if (battle?.terrain === 'colina') return 'macedon_foothills';
  return 'apulia_plains';
}

export function getTerrainAssetPath(theme: BattleEnvironmentThemeId): string {
  return `./assets/images/terrains/terrain_${theme}.webp`;
}

// ---------------------------------------------------------------------------
// Procedural Painted Prop Atlas (17 crisp botanical & regional landmarks)
// ---------------------------------------------------------------------------

function drawProp(
  ctx: CanvasRenderingContext2D,
  name: EnvPropName,
  ox: number,
  oy: number,
  cw: number,
  ch: number,
): void {
  ctx.save();
  ctx.translate(ox, oy);
  const cx = cw / 2;
  const by = ch - 18;

  // Ground contact shadow
  ctx.fillStyle = 'rgba(18, 16, 10, 0.34)';
  ctx.beginPath();
  if (name === 'env_cypress' || name === 'env_obelisk' || name === 'env_menhir') {
    ctx.ellipse(cx + 9, by + 2, 18, 8, 0.14, 0, Math.PI * 2);
  } else if (name === 'env_palisade' || name === 'env_egypt_ruin' || name === 'env_greek_ruin') {
    ctx.ellipse(cx + 6, by + 4, 44, 12, 0.04, 0, Math.PI * 2);
  } else if (name === 'env_reeds' || name === 'env_papyrus' || name === 'env_scrub') {
    ctx.ellipse(cx + 4, by + 2, 22, 8, 0, 0, Math.PI * 2);
  } else {
    ctx.ellipse(cx + 10, by + 3, 30, 11, 0.12, 0, Math.PI * 2);
  }
  ctx.fill();

  switch (name) {
    case 'env_palm': {
      // Curved ringed date palm trunk
      ctx.strokeStyle = '#6B4928';
      ctx.lineWidth = 10;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(cx - 4, by);
      ctx.quadraticCurveTo(cx - 16, by - 52, cx + 6, by - 104);
      ctx.stroke();
      ctx.strokeStyle = '#A07446';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(cx - 6, by - 4);
      ctx.quadraticCurveTo(cx - 17, by - 52, cx + 4, by - 102);
      ctx.stroke();
      // Bark rings
      ctx.strokeStyle = '#4B3118';
      ctx.lineWidth = 1.5;
      for (let i = 1; i <= 9; i++) {
        const t = i / 10;
        const rx = (1 - t) * (1 - t) * (cx - 4) + 2 * (1 - t) * t * (cx - 16) + t * t * (cx + 6);
        const ry = (1 - t) * (1 - t) * by + 2 * (1 - t) * t * (by - 52) + t * t * (by - 104);
        ctx.beginPath();
        ctx.moveTo(rx - 5, ry);
        ctx.lineTo(rx + 5, ry + 1);
        ctx.stroke();
      }
      const crownX = cx + 6;
      const crownY = by - 106;
      // Hanging golden date clusters
      ctx.fillStyle = '#C98A2E';
      ctx.beginPath();
      ctx.arc(crownX - 6, crownY + 8, 4.5, 0, Math.PI * 2);
      ctx.arc(crownX + 6, crownY + 9, 4.5, 0, Math.PI * 2);
      ctx.fill();
      // Layered arched date fronds
      for (let i = 0; i < 10; i++) {
        const a = (i / 10) * Math.PI * 2 + 0.1;
        const len = i % 2 === 0 ? 40 : 31;
        const fx = crownX + Math.cos(a) * len;
        const fy = crownY + Math.sin(a) * 20 + (Math.sin(a) > 0 ? 12 : -6);
        ctx.strokeStyle = i % 3 === 0 ? '#3E6526' : i % 3 === 1 ? '#578034' : '#799E44';
        ctx.lineWidth = 5;
        ctx.beginPath();
        ctx.moveTo(crownX, crownY);
        ctx.quadraticCurveTo((crownX + fx) / 2, crownY - 12, fx, fy);
        ctx.stroke();
        // Fine leaflet notches
        ctx.strokeStyle = i % 2 === 0 ? '#2F4D1C' : '#8DB352';
        ctx.lineWidth = 1.6;
        for (let k = 0.25; k <= 0.85; k += 0.2) {
          const lx = crownX + (fx - crownX) * k;
          const ly = crownY + (fy - crownY) * k - (1 - Math.abs(k - 0.5) * 2) * 5;
          ctx.beginPath();
          ctx.moveTo(lx, ly);
          ctx.lineTo(lx + Math.cos(a) * 3, ly + 8);
          ctx.stroke();
        }
      }
      break;
    }
    case 'env_olive': {
      ctx.strokeStyle = '#533B25';
      ctx.lineWidth = 8;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(cx - 2, by);
      ctx.quadraticCurveTo(cx + 5, by - 22, cx - 3, by - 40);
      ctx.stroke();
      ctx.lineWidth = 4.5;
      ctx.beginPath();
      ctx.moveTo(cx - 2, by - 28);
      ctx.lineTo(cx - 16, by - 50);
      ctx.moveTo(cx - 1, by - 32);
      ctx.lineTo(cx + 18, by - 52);
      ctx.stroke();
      const clusters = [
        [cx - 20, by - 54, 19, '#445838'],
        [cx + 19, by - 52, 18, '#4E6440'],
        [cx - 2, by - 66, 25, '#627A50'],
        [cx - 14, by - 69, 16, '#7C9468'],
        [cx + 10, by - 68, 14, '#8BA375'],
      ] as const;
      for (const [bx, by2, r, col] of clusters) {
        ctx.fillStyle = col;
        ctx.beginPath();
        ctx.ellipse(bx, by2, r, r * 0.78, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    }
    case 'env_cypress': {
      ctx.fillStyle = '#402B19';
      ctx.fillRect(cx - 4, by - 20, 8, 22);
      const grad = ctx.createLinearGradient(cx - 16, by - 122, cx + 16, by - 14);
      grad.addColorStop(0, '#6B8F45');
      grad.addColorStop(0.45, '#355423');
      grad.addColorStop(1, '#1A2B12');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(cx, by - 134);
      ctx.bezierCurveTo(cx + 14, by - 96, cx + 22, by - 46, cx + 13, by - 16);
      ctx.quadraticCurveTo(cx, by - 10, cx - 13, by - 16);
      ctx.bezierCurveTo(cx - 22, by - 46, cx - 14, by - 96, cx, by - 134);
      ctx.fill();
      // Textured sunlit needle strokes
      ctx.strokeStyle = 'rgba(138, 174, 92, 0.35)';
      ctx.lineWidth = 2;
      for (let i = 0; i < 6; i++) {
        ctx.beginPath();
        ctx.moveTo(cx - 7, by - 36 - i * 14);
        ctx.lineTo(cx - 2, by - 48 - i * 14);
        ctx.stroke();
      }
      break;
    }
    case 'env_pine': {
      ctx.fillStyle = '#432C19';
      ctx.fillRect(cx - 5, by - 28, 10, 30);
      const tiers = [
        [by - 32, 34, 24, '#1B3017'],
        [by - 56, 28, 23, '#284520'],
        [by - 78, 22, 22, '#395C2B'],
        [by - 98, 15, 22, '#4F7739'],
      ] as const;
      for (const [ty, halfW, hTier, col] of tiers) {
        ctx.fillStyle = col;
        ctx.beginPath();
        ctx.moveTo(cx, ty - hTier);
        ctx.lineTo(cx + halfW, ty + 6);
        ctx.lineTo(cx + halfW * 0.45, ty + 2);
        ctx.lineTo(cx, ty + 10);
        ctx.lineTo(cx - halfW * 0.45, ty + 2);
        ctx.lineTo(cx - halfW, ty + 6);
        ctx.closePath();
        ctx.fill();
      }
      break;
    }
    case 'env_oak': {
      ctx.fillStyle = '#47301B';
      ctx.fillRect(cx - 7, by - 34, 14, 36);
      ctx.strokeStyle = '#3B2615';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(cx, by - 28);
      ctx.lineTo(cx - 18, by - 50);
      ctx.moveTo(cx, by - 28);
      ctx.lineTo(cx + 18, by - 48);
      ctx.stroke();
      const blobs = [
        [cx - 22, by - 58, 22, '#243C18'],
        [cx + 21, by - 56, 21, '#2D491F'],
        [cx, by - 74, 28, '#3E6128'],
        [cx - 12, by - 82, 18, '#557B35'],
        [cx + 10, by - 72, 15, '#4A6E30'],
      ] as const;
      for (const [bx, by2, r, col] of blobs) {
        ctx.fillStyle = col;
        ctx.beginPath();
        ctx.arc(bx, by2, r, 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    }
    case 'env_acacia': {
      // Iconic flat-topped North African / Sahel thorn acacia for Zama!
      ctx.strokeStyle = '#543820';
      ctx.lineWidth = 6;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(cx, by);
      ctx.quadraticCurveTo(cx - 6, by - 28, cx + 2, by - 52);
      ctx.stroke();
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.moveTo(cx + 1, by - 42);
      ctx.lineTo(cx - 24, by - 64);
      ctx.moveTo(cx + 1, by - 46);
      ctx.lineTo(cx + 26, by - 66);
      ctx.moveTo(cx + 1, by - 48);
      ctx.lineTo(cx + 2, by - 68);
      ctx.stroke();
      // Wide flat layered umbrella crown
      ctx.fillStyle = '#4B572A';
      ctx.beginPath();
      ctx.ellipse(cx - 18, by - 68, 26, 9, 0, 0, Math.PI * 2);
      ctx.ellipse(cx + 18, by - 69, 25, 9, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#6D7A39';
      ctx.beginPath();
      ctx.ellipse(cx - 2, by - 74, 34, 10, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#8B9548';
      ctx.beginPath();
      ctx.ellipse(cx - 8, by - 77, 20, 6, 0, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
    case 'env_papyrus': {
      // Tall slender Nile papyrus stalks with feathery umbels
      const stalks = [-16, -9, -2, 4, 11, 18];
      for (let i = 0; i < stalks.length; i++) {
        const sx = cx + stalks[i];
        const sh = 52 + (i % 3) * 14;
        const lean = stalks[i] * 0.45;
        ctx.strokeStyle = i % 2 === 0 ? '#3A6E29' : '#4E8634';
        ctx.lineWidth = 2.6;
        ctx.beginPath();
        ctx.moveTo(sx, by);
        ctx.quadraticCurveTo(sx + lean * 0.4, by - sh * 0.55, sx + lean, by - sh);
        ctx.stroke();
        // Umbel starburst head
        const ux = sx + lean;
        const uy = by - sh;
        ctx.strokeStyle = i % 2 === 0 ? '#6EA342' : '#8EBE52';
        ctx.lineWidth = 1.4;
        for (let k = -3; k <= 3; k++) {
          ctx.beginPath();
          ctx.moveTo(ux, uy);
          ctx.lineTo(ux + k * 3.2, uy - 9 + Math.abs(k) * 1.4);
          ctx.stroke();
        }
      }
      break;
    }
    case 'env_reeds': {
      const blades = [-18, -13, -8, -4, 0, 5, 9, 14, 19];
      for (let i = 0; i < blades.length; i++) {
        const bx = cx + blades[i];
        const bh = 30 + (i % 4) * 10;
        const tilt = (i - 4) * 2.2;
        ctx.strokeStyle = i % 2 === 0 ? '#4A5E2F' : '#6A7B3B';
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.moveTo(bx, by);
        ctx.quadraticCurveTo(bx + tilt * 0.5, by - bh * 0.6, bx + tilt, by - bh);
        ctx.stroke();
        if (i === 2 || i === 5 || i === 7) {
          ctx.fillStyle = '#5B3A1E';
          ctx.fillRect(bx + tilt - 2.2, by - bh + 5, 4.4, 11);
        }
      }
      break;
    }
    case 'env_scrub': {
      const puffs = [
        [cx - 14, by - 12, 12, '#5E5B32'],
        [cx + 12, by - 11, 11, '#54502D'],
        [cx, by - 18, 14, '#79713D'],
        [cx - 4, by - 22, 9, '#93894E'],
      ] as const;
      for (const [px, py, r, col] of puffs) {
        ctx.fillStyle = col;
        ctx.beginPath();
        ctx.ellipse(px, py, r, r * 0.72, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    }
    case 'env_obelisk': {
      // Stepped pedestal
      ctx.fillStyle = '#8F774B';
      ctx.fillRect(cx - 18, by - 16, 36, 16);
      ctx.fillStyle = '#BBA06C';
      ctx.fillRect(cx - 14, by - 24, 28, 8);
      // Tapered sandstone obelisk shaft (left sunlit, right shaded)
      ctx.fillStyle = '#DAC18B';
      ctx.beginPath();
      ctx.moveTo(cx - 10, by - 24);
      ctx.lineTo(cx, by - 24);
      ctx.lineTo(cx, by - 134);
      ctx.lineTo(cx - 6, by - 134);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#9D8252';
      ctx.beginPath();
      ctx.moveTo(cx, by - 24);
      ctx.lineTo(cx + 10, by - 24);
      ctx.lineTo(cx + 6, by - 134);
      ctx.lineTo(cx, by - 134);
      ctx.closePath();
      ctx.fill();
      // Subtle carved hieroglyph ticks
      ctx.fillStyle = 'rgba(72, 52, 26, 0.45)';
      for (let y = by - 120; y < by - 36; y += 9) {
        ctx.fillRect(cx - 4, y, 3, 4);
        ctx.fillRect(cx + 1, y + 2, 3, 3);
      }
      // Gilded pyramidion cap
      ctx.fillStyle = '#F2CE68';
      ctx.beginPath();
      ctx.moveTo(cx - 6, by - 134);
      ctx.lineTo(cx, by - 154);
      ctx.lineTo(cx, by - 134);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#B88D2E';
      ctx.beginPath();
      ctx.moveTo(cx, by - 154);
      ctx.lineTo(cx + 6, by - 134);
      ctx.lineTo(cx, by - 134);
      ctx.closePath();
      ctx.fill();
      break;
    }
    case 'env_egypt_ruin': {
      // Base platform
      ctx.fillStyle = '#8F774B';
      ctx.fillRect(cx - 44, by - 14, 88, 14);
      ctx.fillStyle = '#C7AE78';
      ctx.fillRect(cx - 42, by - 18, 84, 5);
      // 3 Lotus-capital sandstone columns
      for (const lx of [-28, 0, 28]) {
        const colH = lx === 28 ? 52 : 76;
        const gx = cx + lx;
        ctx.fillStyle = '#D5BA82';
        ctx.fillRect(gx - 7, by - 18 - colH, 8, colH);
        ctx.fillStyle = '#997E4D';
        ctx.fillRect(gx + 1, by - 18 - colH, 6, colH);
        // Lotus capital
        ctx.fillStyle = '#DEC692';
        ctx.beginPath();
        ctx.moveTo(gx - 11, by - 18 - colH - 9);
        ctx.lineTo(gx + 11, by - 18 - colH - 9);
        ctx.lineTo(gx + 7, by - 18 - colH);
        ctx.lineTo(gx - 7, by - 18 - colH);
        ctx.closePath();
        ctx.fill();
      }
      // Broken painted architrave spanning left two columns
      ctx.fillStyle = '#DFC793';
      ctx.fillRect(cx - 40, by - 112, 54, 11);
      ctx.fillStyle = '#2B7D8C';
      ctx.fillRect(cx - 40, by - 109, 54, 3);
      ctx.fillStyle = '#A88A56';
      ctx.fillRect(cx - 40, by - 102, 54, 4);
      break;
    }
    case 'env_greek_ruin': {
      // Marble plinth
      ctx.fillStyle = '#8F8E84';
      ctx.fillRect(cx - 42, by - 12, 84, 12);
      ctx.fillStyle = '#C9C7BC';
      ctx.fillRect(cx - 39, by - 17, 78, 5);
      // Fluted white marble Doric columns
      for (const lx of [-26, 0, 26]) {
        const colH = lx === 26 ? 48 : 80;
        const gx = cx + lx;
        ctx.fillStyle = '#E6E4DA';
        ctx.fillRect(gx - 7, by - 17 - colH, 9, colH);
        ctx.fillStyle = '#A8A69B';
        ctx.fillRect(gx + 2, by - 17 - colH, 5, colH);
        // Fluting lines
        ctx.strokeStyle = 'rgba(110, 108, 98, 0.35)';
        ctx.lineWidth = 1;
        for (const fx of [-4, 0, 3]) {
          ctx.beginPath();
          ctx.moveTo(gx + fx, by - 17);
          ctx.lineTo(gx + fx, by - 17 - colH);
          ctx.stroke();
        }
        if (lx !== 26) {
          ctx.fillStyle = '#ECEAE0';
          ctx.fillRect(gx - 10, by - 23 - colH, 20, 6);
        }
      }
      // Fallen pediment beam
      ctx.fillStyle = '#DCDBD0';
      ctx.fillRect(cx - 38, by - 110, 52, 10);
      ctx.fillStyle = '#9D9B90';
      ctx.fillRect(cx - 38, by - 102, 52, 3);
      break;
    }
    case 'env_palisade': {
      // Earthwork embankment mound
      ctx.fillStyle = '#56412A';
      ctx.beginPath();
      ctx.ellipse(cx, by - 6, 48, 16, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#73583A';
      ctx.beginPath();
      ctx.ellipse(cx - 4, by - 9, 42, 10, 0, 0, Math.PI * 2);
      ctx.fill();
      // Sharpened Roman timber stakes
      for (let x = -38; x <= 38; x += 8) {
        const sh = 34 + ((x * 7) & 7);
        ctx.fillStyle = x % 16 === 0 ? '#7E5A35' : '#654627';
        ctx.beginPath();
        ctx.moveTo(cx + x - 3.5, by - 10);
        ctx.lineTo(cx + x - 3.5, by - 10 - sh + 8);
        ctx.lineTo(cx + x, by - 10 - sh);
        ctx.lineTo(cx + x + 3.5, by - 10 - sh + 8);
        ctx.lineTo(cx + x + 3.5, by - 10);
        ctx.closePath();
        ctx.fill();
      }
      // Crossbeam binding
      ctx.fillStyle = '#4A331C';
      ctx.fillRect(cx - 41, by - 26, 82, 5);
      break;
    }
    case 'env_watchtower': {
      // Four timber corner posts
      ctx.strokeStyle = '#5A3E22';
      ctx.lineWidth = 6;
      for (const px of [-20, 18]) {
        ctx.beginPath();
        ctx.moveTo(cx + px, by);
        ctx.lineTo(cx + px * 0.78, by - 96);
        ctx.stroke();
      }
      // Cross-bracing
      ctx.strokeStyle = '#483018';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(cx - 19, by - 8);
      ctx.lineTo(cx + 16, by - 46);
      ctx.moveTo(cx + 17, by - 8);
      ctx.lineTo(cx - 17, by - 46);
      ctx.stroke();
      // Wooden balcony platform
      ctx.fillStyle = '#7C5832';
      ctx.fillRect(cx - 26, by - 76, 52, 22);
      ctx.fillStyle = '#4F361C';
      ctx.fillRect(cx - 28, by - 56, 56, 6);
      // Corner upper posts
      ctx.fillStyle = '#5A3E22';
      ctx.fillRect(cx - 24, by - 106, 5, 32);
      ctx.fillRect(cx + 19, by - 106, 5, 32);
      // Pitched shingle roof
      ctx.fillStyle = '#8F3524';
      ctx.beginPath();
      ctx.moveTo(cx, by - 130);
      ctx.lineTo(cx + 32, by - 102);
      ctx.lineTo(cx - 32, by - 102);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#6B2418';
      ctx.beginPath();
      ctx.moveTo(cx, by - 130);
      ctx.lineTo(cx + 32, by - 102);
      ctx.lineTo(cx, by - 102);
      ctx.closePath();
      ctx.fill();
      break;
    }
    case 'env_menhir': {
      // Mossy carved Celtic standing stone
      ctx.fillStyle = '#6D7166';
      ctx.beginPath();
      ctx.moveTo(cx - 16, by);
      ctx.lineTo(cx - 14, by - 64);
      ctx.lineTo(cx - 2, by - 84);
      ctx.lineTo(cx + 12, by - 68);
      ctx.lineTo(cx + 15, by);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#979B8E';
      ctx.beginPath();
      ctx.moveTo(cx - 14, by);
      ctx.lineTo(cx - 12, by - 62);
      ctx.lineTo(cx - 2, by - 82);
      ctx.lineTo(cx, by);
      ctx.closePath();
      ctx.fill();
      // Moss patch & spiral carving
      ctx.fillStyle = '#4B6B32';
      ctx.beginPath();
      ctx.ellipse(cx - 5, by - 62, 7, 10, 0.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(46, 48, 40, 0.55)';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(cx + 2, by - 40, 7, 0, Math.PI * 1.8);
      ctx.stroke();
      break;
    }
    case 'env_camp_tent': {
      // Weathered Roman / Punic leather campaign pavilion tent
      ctx.fillStyle = '#A88C5E';
      ctx.beginPath();
      ctx.moveTo(cx - 32, by - 4);
      ctx.lineTo(cx, by - 48);
      ctx.lineTo(cx + 32, by - 4);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#D5BC8B';
      ctx.beginPath();
      ctx.moveTo(cx - 32, by - 4);
      ctx.lineTo(cx, by - 48);
      ctx.lineTo(cx - 2, by - 4);
      ctx.closePath();
      ctx.fill();
      // Dark doorway flap & red-gold ridge banner
      ctx.fillStyle = '#2B1D12';
      ctx.beginPath();
      ctx.moveTo(cx - 9, by - 4);
      ctx.lineTo(cx, by - 26);
      ctx.lineTo(cx + 9, by - 4);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#6E4C28';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(cx, by - 48);
      ctx.lineTo(cx, by - 70);
      ctx.stroke();
      ctx.fillStyle = '#9D221C';
      ctx.beginPath();
      ctx.moveTo(cx, by - 69);
      ctx.lineTo(cx + 18, by - 64);
      ctx.lineTo(cx, by - 58);
      ctx.closePath();
      ctx.fill();
      break;
    }
    case 'env_wheat_sheaf': {
      // Low limestone field wall fragment + bundled golden Apulian wheat sheaves
      ctx.fillStyle = '#8F8268';
      ctx.fillRect(cx - 34, by - 14, 68, 12);
      ctx.fillStyle = '#B8AB8C';
      ctx.fillRect(cx - 32, by - 18, 64, 5);
      for (const sx of [-16, 12]) {
        const gx = cx + sx;
        ctx.fillStyle = '#C99B3E';
        ctx.beginPath();
        ctx.ellipse(gx, by - 16, 11, 18, -0.1, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#E8C568';
        ctx.beginPath();
        ctx.ellipse(gx - 2, by - 22, 9, 13, 0.1, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#6E4D1B';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.moveTo(gx - 9, by - 14);
        ctx.lineTo(gx + 9, by - 14);
        ctx.stroke();
      }
      break;
    }
  }
  ctx.restore();
}

export function registerBattleEnvProps(scene: Phaser.Scene): void {
  if (scene.textures.exists(BATTLE_ENV_PROPS_KEY)) return;
  const cw = 112;
  const ch = 184;
  const cols = 9;
  const canvasTex = scene.textures.createCanvas(BATTLE_ENV_PROPS_KEY, cols * cw, 2 * ch);
  if (!canvasTex) return;
  const ctx = canvasTex.getContext();
  ctx.clearRect(0, 0, cols * cw, 2 * ch);

  const names: EnvPropName[] = [
    'env_palm',
    'env_olive',
    'env_cypress',
    'env_pine',
    'env_oak',
    'env_acacia',
    'env_papyrus',
    'env_reeds',
    'env_scrub',
    'env_obelisk',
    'env_egypt_ruin',
    'env_greek_ruin',
    'env_palisade',
    'env_watchtower',
    'env_menhir',
    'env_camp_tent',
    'env_wheat_sheaf',
  ];

  names.forEach((name, idx) => {
    const col = idx % cols;
    const row = Math.floor(idx / cols);
    drawProp(ctx, name, col * cw, row * ch, cw, ch);
    canvasTex.add(name, 0, col * cw, row * ch, cw, ch);
  });

  canvasTex.refresh();
}

// ---------------------------------------------------------------------------
// Continuous Organic Meandering River Spline (100% aligned with collision)
// ---------------------------------------------------------------------------

interface RiverAnchors {
  points: Vec2[];
  halfWidth: number;
}

function getRiverAnchors(battle: BattleState): RiverAnchors | null {
  const rioFeats = battle.features.filter((f) => f.type === 'rio');
  if (rioFeats.length === 0) return null;
  const all = battle.features
    .filter((f) => f.type === 'rio' || f.type === 'vau')
    .sort((a, b) => a.y - b.y);
  const avgHalfW =
    rioFeats.reduce((acc, f) => acc + Math.max(24, f.radiusX), 0) / rioFeats.length;
  return {
    points: all.map((f) => ({ x: f.x, y: f.y })),
    halfWidth: avgHalfW,
  };
}

export function sampleRiverCenterX(battle: BattleState, y: number): number | null {
  const anchors = getRiverAnchors(battle);
  if (!anchors || anchors.points.length === 0) return null;
  const pts = anchors.points;
  let baseX = pts[0].x;
  let minDistToAnchor = Infinity;

  if (y <= pts[0].y) {
    baseX = pts[0].x;
    minDistToAnchor = pts[0].y - y;
  } else if (y >= pts[pts.length - 1].y) {
    baseX = pts[pts.length - 1].x;
    minDistToAnchor = y - pts[pts.length - 1].y;
  } else {
    for (let i = 0; i < pts.length - 1; i++) {
      const p0 = pts[i];
      const p1 = pts[i + 1];
      if (y >= p0.y && y <= p1.y) {
        const t = (y - p0.y) / Math.max(1, p1.y - p0.y);
        const smooth = t * t * (3 - 2 * t);
        baseX = p0.x + (p1.x - p0.x) * smooth;
        minDistToAnchor = Math.min(y - p0.y, p1.y - y);
        break;
      }
    }
  }

  // Gentle organic meander damped smoothly to 0 near exact rio/vau anchors
  const damp = Math.min(1, minDistToAnchor / 140);
  const meander =
    (Math.sin(y * 0.0062 + 0.5) * 16 + Math.sin(y * 0.0145 + 1.2) * 5) * damp;
  // Slightly stronger graceful drift off-screen top/bottom
  const offScreen =
    y < 0 ? Math.sin(y * 0.004) * 38 : y > battle.fieldHeight ? Math.sin((y - battle.fieldHeight) * 0.004) * 38 : 0;
  return baseX + meander + offScreen;
}

function fillRiverRibbon(
  g: Phaser.GameObjects.Graphics,
  battle: BattleState,
  halfWidthFn: (y: number) => number,
  color: number,
  alpha: number,
): void {
  const yMin = -480;
  const yMax = battle.fieldHeight + 480;
  const step = 36;
  const leftPts: Vec2[] = [];
  const rightPts: Vec2[] = [];

  for (let y = yMin; y <= yMax; y += step) {
    const cx = sampleRiverCenterX(battle, y);
    if (cx === null) return;
    const hw = halfWidthFn(y);
    const edgeWobble = Math.sin(y * 0.021) * 3.5 + Math.cos(y * 0.037) * 2.0;
    leftPts.push({ x: cx - hw + edgeWobble, y });
    rightPts.push({ x: cx + hw + edgeWobble * 0.7, y });
  }

  g.fillStyle(color, alpha);
  g.beginPath();
  g.moveTo(leftPts[0].x, leftPts[0].y);
  for (let i = 1; i < leftPts.length; i++) g.lineTo(leftPts[i].x, leftPts[i].y);
  for (let i = rightPts.length - 1; i >= 0; i--) g.lineTo(rightPts[i].x, rightPts[i].y);
  g.closePath();
  g.fillPath();
}

export function drawMinimapRiver(
  ctx: CanvasRenderingContext2D,
  battle: BattleState,
  sx: number,
  sy: number,
  color: string,
): boolean {
  const anchors = getRiverAnchors(battle);
  if (!anchors) return false;
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = Math.max(4, anchors.halfWidth * 1.9 * sx);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.beginPath();
  for (let y = 0; y <= battle.fieldHeight; y += 30) {
    const cx = sampleRiverCenterX(battle, y);
    if (cx === null) break;
    if (y === 0) ctx.moveTo(cx * sx, y * sy);
    else ctx.lineTo(cx * sx, y * sy);
  }
  ctx.stroke();
  ctx.restore();
  return true;
}

// ---------------------------------------------------------------------------
// Sculpted 2.5D Hills, Continuous Rivers, Fords & Faceted Rocks
// ---------------------------------------------------------------------------

function buildOrganicPolygon(
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  seed: number,
  verts = 24,
  wobble = 0.14,
): Vec2[] {
  const pts: Vec2[] = [];
  for (let i = 0; i < verts; i++) {
    const a = (i / verts) * Math.PI * 2;
    const mod =
      1 +
      Math.sin(a * 3 + seed * 1.7) * wobble * 0.6 +
      Math.cos(a * 5 - seed * 0.9) * wobble * 0.4;
    pts.push({ x: cx + Math.cos(a) * rx * mod, y: cy + Math.sin(a) * ry * mod });
  }
  return pts;
}

function drawPoly(g: Phaser.GameObjects.Graphics, pts: Vec2[]): void {
  if (pts.length < 3) return;
  g.beginPath();
  g.moveTo(pts[0].x, pts[0].y);
  for (let i = 1; i < pts.length; i++) g.lineTo(pts[i].x, pts[i].y);
  g.closePath();
}

export function drawBattleEnvironmentBase(
  battle: BattleState,
  theme: BattleEnvironmentThemeId,
  tg: Phaser.GameObjects.Graphics,
  addTerrainLabel: (x: number, y: number, text: string) => void,
): void {
  const meta = BATTLE_THEME_META[theme];
  const fw = battle.fieldWidth;
  const fh = battle.fieldHeight;
  tg.clear();

  // Moldura topográfica discreta da zona de combate
  tg.lineStyle(2.6, meta.borderColor, 0.30);
  tg.strokeRect(0, 0, fw, fh);
  tg.lineStyle(1, 0x261a0c, 0.45);
  tg.strokeRect(-4, -4, fw + 8, fh + 8);

  // Estrada / trilha regional (não risca sobre a Via já pintada de Trasimeno)
  if (theme !== 'tuscan_lakeshore') {
    tg.lineStyle(20, meta.roadColor, meta.roadAlpha);
    tg.beginPath();
    tg.moveTo(-80, fh * 0.51);
    tg.lineTo(fw * 0.32, fh * 0.485);
    tg.lineTo(fw * 0.50, fh * 0.505);
    tg.lineTo(fw * 0.72, fh * 0.475);
    tg.lineTo(fw + 80, fh * 0.51);
    tg.strokePath();
  }

  // Manchas orgânicas e pedriscos de superfície
  for (let i = 0; i < 44; i++) {
    const sx = ((i * 337 + 91) % (fw - 80)) + 40;
    const sy = ((i * 211 + 63) % (fh - 160)) + 60;
    tg.fillStyle(meta.speckColor, 0.08 + (i % 3) * 0.03);
    tg.fillEllipse(sx, sy, 14 + (i % 5) * 5, 7 + (i % 3) * 3);
  }

  // Poças reflexivas sutis sob chuva em Magnésia e Alésia
  if (theme === 'anatolia_valley' || theme === 'gallic_siege') {
    for (let i = 0; i < 7; i++) {
      const px = 220 + ((i * 211) % 1160);
      const py = 260 + ((i * 173) % 460);
      tg.fillStyle(0x4f6d7d, 0.24);
      tg.fillEllipse(px, py, 44 + (i % 3) * 14, 15 + (i % 2) * 5);
      tg.lineStyle(1, 0xa8c8d8, 0.22);
      tg.strokeEllipse(px - 2, py - 1, 38 + (i % 3) * 12, 11 + (i % 2) * 4);
    }
  }

  // 1. Colinas orgânicas esculpidas 2.5D com estratos e sombra direcional SE
  for (let idx = 0; idx < battle.features.length; idx++) {
    const f = battle.features[idx];
    if (f.type === 'colina') {
      const seed = idx * 3.7 + f.x * 0.01;
      const shPts = buildOrganicPolygon(f.x + 18, f.y + 18, f.radiusX * 1.02, f.radiusY * 0.96, seed, 24, 0.14);
      const midPts = buildOrganicPolygon(f.x, f.y, f.radiusX * 0.94, f.radiusY * 0.88, seed, 24, 0.14);
      const strataPts = buildOrganicPolygon(f.x - 6, f.y - 6, f.radiusX * 0.72, f.radiusY * 0.66, seed + 0.5, 22, 0.13);
      const hiPts = buildOrganicPolygon(f.x - 14, f.y - 12, f.radiusX * 0.48, f.radiusY * 0.44, seed + 1.1, 20, 0.12);

      tg.fillStyle(meta.hillShadow, 0.22);
      drawPoly(tg, shPts);
      tg.fillPath();

      tg.fillStyle(meta.hillMid, 0.25);
      drawPoly(tg, midPts);
      tg.fillPath();
      tg.lineStyle(1.4, meta.hillStrata, 0.22);
      drawPoly(tg, midPts);
      tg.strokePath();

      tg.fillStyle(meta.hillStrata, 0.16);
      drawPoly(tg, strataPts);
      tg.fillPath();

      tg.fillStyle(meta.hillHi, 0.22);
      drawPoly(tg, hiPts);
      tg.fillPath();
      tg.lineStyle(1.2, meta.hillHi, 0.30);
      drawPoly(tg, hiPts);
      tg.strokePath();

      addTerrainLabel(f.x, f.y - f.radiusY * 0.62, 'COLINA +20%');
    } else if (f.type === 'floresta') {
      const labelY = f.y < 240 ? f.y + f.radiusY + 12 : f.y - f.radiusY - 34;
      addTerrainLabel(f.x, labelY, 'FLORESTA');
    }
  }

  // 2. Rio contínuo sinuoso orgânico (substitui pílulas azuis desconectadas!)
  const anchors = getRiverAnchors(battle);
  if (anchors) {
    const hw = anchors.halfWidth;
    // Margem aluvial fértil
    fillRiverRibbon(tg, battle, () => hw * 1.95, meta.bankOuter, 0.42);
    // Beira úmida sombreada
    fillRiverRibbon(tg, battle, () => hw * 1.42, meta.bankInner, 0.62);
    // Canal profundo contínuo
    fillRiverRibbon(tg, battle, () => hw * 1.06, meta.waterDeep, 0.94);
    // Correnteza média
    fillRiverRibbon(tg, battle, () => hw * 0.72, meta.waterMid, 0.72);
    // Faixa iluminada superior esquerda
    fillRiverRibbon(tg, battle, () => hw * 0.28, meta.waterHighlight, 0.22);
  }

  // 3. Vaus realistas integrados ao leito do rio com pedras, estacas e trilhas
  for (const f of battle.features) {
    if (f.type !== 'vau') continue;
    const cx = sampleRiverCenterX(battle, f.y) ?? f.x;
    // Trilhas de aproximação oeste/leste
    tg.lineStyle(22, meta.fordSand, 0.40);
    tg.beginPath();
    tg.moveTo(cx - f.radiusX * 2.1, f.y);
    tg.lineTo(cx + f.radiusX * 2.1, f.y);
    tg.strokePath();

    // Banco de cascalho/areia raso
    const shoalPts = buildOrganicPolygon(cx, f.y, f.radiusX * 1.18, f.radiusY * 0.78, f.y * 0.02, 20, 0.12);
    tg.fillStyle(meta.fordSand, 0.88);
    drawPoly(tg, shoalPts);
    tg.fillPath();
    tg.lineStyle(1.8, meta.fordStone, 0.56);
    drawPoly(tg, shoalPts);
    tg.strokePath();

    // Pedras submersas de travessia
    tg.fillStyle(meta.fordStone, 0.88);
    for (let i = -3; i <= 3; i++) {
      tg.fillEllipse(cx + i * 14, f.y + (i % 2 === 0 ? -9 : 11), 11, 6.5);
    }

    // Estacas de madeira marcando o vau nas duas margens
    const postOffsets = [
      [-f.radiusX * 0.92, -f.radiusY * 0.55],
      [f.radiusX * 0.92, -f.radiusY * 0.55],
      [-f.radiusX * 0.92, f.radiusY * 0.55],
      [f.radiusX * 0.92, f.radiusY * 0.55],
    ] as const;
    for (const [px, py] of postOffsets) {
      tg.fillStyle(0x2d1d10, 0.72);
      tg.fillRect(cx + px - 2, f.y + py - 14, 5, 16);
      tg.fillStyle(0x7c5933, 1);
      tg.fillRect(cx + px - 3, f.y + py - 16, 4.5, 15);
    }

    addTerrainLabel(cx, f.y - f.radiusY * 0.72, 'VAU');
  }

  // 4. Rochedos isométricos facetados (sem ovais cinza chapados)
  for (let idx = 0; idx < battle.features.length; idx++) {
    const f = battle.features[idx];
    if (f.type !== 'rochedo') continue;
    const boulders = [
      { ox: -f.radiusX * 0.34, oy: f.radiusY * 0.08, s: 0.72 },
      { ox: f.radiusX * 0.06, oy: -f.radiusY * 0.06, s: 1.0 },
      { ox: f.radiusX * 0.42, oy: f.radiusY * 0.14, s: 0.62 },
    ];
    for (const b of boulders) {
      const bx = f.x + b.ox;
      const by = f.y + b.oy;
      const rx = f.radiusX * 0.62 * b.s;
      const ry = f.radiusY * 0.76 * b.s;

      // Sombra projetada SE
      tg.fillStyle(meta.rockShadow, 0.46);
      tg.fillEllipse(bx + 10 * b.s, by + 8 * b.s, rx * 2.1, ry * 1.15);

      // Face base escura
      const crag: Vec2[] = [
        { x: bx - rx, y: by + ry * 0.25 },
        { x: bx - rx * 0.65, y: by - ry * 0.68 },
        { x: bx - rx * 0.12, y: by - ry },
        { x: bx + rx * 0.62, y: by - ry * 0.56 },
        { x: bx + rx, y: by + ry * 0.18 },
        { x: bx + rx * 0.45, y: by + ry * 0.65 },
        { x: bx - rx * 0.52, y: by + ry * 0.58 },
      ];
      tg.fillStyle(meta.rockDark, 1);
      drawPoly(tg, crag);
      tg.fillPath();

      // Face principal média
      const midFace: Vec2[] = [
        crag[0],
        crag[1],
        crag[2],
        { x: bx + rx * 0.12, y: by + ry * 0.05 },
        { x: bx - rx * 0.25, y: by + ry * 0.50 },
      ];
      tg.fillStyle(meta.rockBase, 1);
      drawPoly(tg, midFace);
      tg.fillPath();

      // Chanfro iluminado NW
      const topFacet: Vec2[] = [
        crag[1],
        crag[2],
        crag[3],
        { x: bx + rx * 0.10, y: by - ry * 0.18 },
        { x: bx - rx * 0.36, y: by - ry * 0.12 },
      ];
      tg.fillStyle(meta.rockHi, 0.94);
      drawPoly(tg, topFacet);
      tg.fillPath();

      // Aresta de contorno sutil
      tg.lineStyle(1.1, meta.rockShadow, 0.65);
      drawPoly(tg, crag);
      tg.strokePath();
    }
  }
}

export function drawRiverCurrentAnimation(
  rg: Phaser.GameObjects.Graphics,
  battle: BattleState,
  theme: BattleEnvironmentThemeId,
  animTime: number,
): void {
  const anchors = getRiverAnchors(battle);
  if (!anchors) return;
  const meta = BATTLE_THEME_META[theme];
  const fords = battle.features.filter((f) => f.type === 'vau');

  rg.lineStyle(1.9, meta.waterHighlight, 0.36);
  const yStart = -200;
  const ySpan = battle.fieldHeight + 400;

  for (let i = 0; i < 24; i++) {
    const lane = ((i % 3) - 1) * anchors.halfWidth * 0.42;
    const rawY = ((i * 86 + animTime * 48) % ySpan) + yStart;
    // Atenua/pula sobre o banco raso do vau
    if (fords.some((fd) => Math.abs(rawY - fd.y) < fd.radiusY * 0.62)) continue;
    const cx0 = sampleRiverCenterX(battle, rawY);
    const cx1 = sampleRiverCenterX(battle, rawY + 26);
    if (cx0 === null || cx1 === null) continue;
    rg.beginPath();
    rg.moveTo(cx0 + lane, rawY);
    rg.lineTo(cx1 + lane, rawY + 26);
    rg.strokePath();
  }
}

// ---------------------------------------------------------------------------
// Botanical Groves, Riverbank Reeds/Papyrus & Perimeter Scenic Landmarks
// ---------------------------------------------------------------------------

export function spawnBattleEnvironmentProps(
  scene: Phaser.Scene,
  battle: BattleState,
  theme: BattleEnvironmentThemeId,
): { swayingProps: SwayingPropRef[]; staticProps: Phaser.GameObjects.Image[] } {
  const meta = BATTLE_THEME_META[theme];
  const swayingProps: SwayingPropRef[] = [];
  const staticProps: Phaser.GameObjects.Image[] = [];

  const hasPropsAtlas = scene.textures.exists(BATTLE_ENV_PROPS_KEY);

  const placeProp = (
    name: EnvPropName,
    x: number,
    y: number,
    scale: number,
    depth: number,
    sways: boolean,
  ) => {
    if (!hasPropsAtlas) return;
    const img = scene.add.image(x, y, BATTLE_ENV_PROPS_KEY, name);
    img.setOrigin(0.5, 0.90);
    img.setScale(scale);
    img.setDepth(depth);
    if (sways) swayingProps.push({ sprite: img, phase: x * 0.028 + y * 0.019 });
    else staticProps.push(img);
  };

  // 1. Bosques de batalha (features do tipo 'floresta')
  const groveOffsets = [
    [-0.58, -0.34],
    [0.50, -0.36],
    [-0.44, 0.30],
    [0.52, 0.28],
    [0.02, -0.45],
    [-0.18, 0.08],
    [0.24, 0.05],
    [0.0, 0.42],
    [-0.74, 0.02],
    [0.74, -0.05],
  ] as const;

  for (const f of battle.features) {
    if (f.type !== 'floresta') continue;
    groveOffsets.forEach(([ox, oy], idx) => {
      const tx = f.x + ox * f.radiusX * 0.92;
      const ty = f.y + oy * f.radiusY * 0.92;
      const prop = meta.forestPalette[idx % meta.forestPalette.length];
      const sc = (prop === 'env_scrub' ? 0.56 : 0.62) + (idx % 3) * 0.11;
      placeProp(prop, tx, ty, sc, 5, true);
    });
  }

  // 2. Margens contínuas do rio (papiro e palmeiras no Nilo, juncos na Anatólia) — evitando os vaus!
  const anchors = getRiverAnchors(battle);
  if (anchors) {
    const fords = battle.features.filter((f) => f.type === 'vau');
    for (let y = -10; y <= battle.fieldHeight + 40; y += 64) {
      if (fords.some((fd) => Math.abs(y - fd.y) < fd.radiusY + 34)) continue;
      const cx = sampleRiverCenterX(battle, y);
      if (cx === null) continue;
      const side = (Math.floor(y / 64) % 2 === 0 ? -1 : 1);
      const prop = meta.riverBankProps[Math.floor(Math.abs(y) / 64) % meta.riverBankProps.length];
      const dist = anchors.halfWidth * (prop === 'env_palm' ? 1.75 : 1.38);
      placeProp(prop, cx + side * dist, y, prop === 'env_palm' ? 0.72 : 0.58, 5, true);
      if (theme === 'nile_delta' && Math.floor(y / 64) % 2 === 1) {
        placeProp('env_papyrus', cx - side * (anchors.halfWidth * 1.32), y + 18, 0.54, 5, true);
      }
    }
  }

  // 3. Marcos arquitetônicos e cenográficos ESTRITAMENTE fora das áreas de movimento/combate
  const fw = battle.fieldWidth;
  switch (theme) {
    case 'nile_delta':
      placeProp('env_obelisk', 1020, 32, 0.92, 4.9, false);
      placeProp('env_egypt_ruin', 1185, 42, 0.96, 4.9, false);
      placeProp('env_palm', 1085, 44, 0.88, 5, true);
      placeProp('env_palm', 520, 38, 0.86, 5, true);
      placeProp('env_egypt_ruin', 410, 965, 0.92, 5.2, false);
      placeProp('env_obelisk', 1170, 960, 0.84, 5.2, false);
      placeProp('env_palm', 1240, 968, 0.88, 5.2, true);
      placeProp('env_palm', 310, 962, 0.84, 5.2, true);
      break;

    case 'gallic_siege':
      for (let x = 140; x <= fw - 140; x += 210) {
        placeProp('env_palisade', x, 36, 0.88, 4.9, false);
        placeProp('env_palisade', x, 956, 0.88, 5.2, false);
      }
      placeProp('env_watchtower', 260, 42, 0.92, 4.9, false);
      placeProp('env_watchtower', 1320, 42, 0.92, 4.9, false);
      placeProp('env_watchtower', 460, 964, 0.90, 5.2, false);
      placeProp('env_menhir', 1564, 480, 0.88, 5, false);
      placeProp('env_menhir', 1568, 640, 0.78, 5, false);
      placeProp('env_camp_tent', 24, 340, 0.82, 5, false);
      break;

    case 'greek_highlands':
      placeProp('env_greek_ruin', 560, 36, 0.94, 4.9, false);
      placeProp('env_greek_ruin', 1120, 958, 0.92, 5.2, false);
      placeProp('env_olive', 655, 42, 0.76, 5, true);
      placeProp('env_scrub', 1020, 964, 0.62, 5.2, true);
      placeProp('env_camp_tent', 22, 460, 0.80, 5, false);
      break;

    case 'macedon_foothills':
      placeProp('env_greek_ruin', 1160, 36, 0.92, 4.9, false);
      placeProp('env_cypress', 1245, 44, 0.84, 5, true);
      placeProp('env_cypress', 390, 964, 0.84, 5.2, true);
      placeProp('env_camp_tent', 22, 420, 0.82, 5, false);
      placeProp('env_camp_tent', 1574, 500, 0.80, 5, false);
      break;

    case 'tunisia_steppe':
      placeProp('env_camp_tent', 18, 355, 0.84, 5, false);
      placeProp('env_camp_tent', 20, 560, 0.80, 5, false);
      placeProp('env_camp_tent', 1578, 415, 0.84, 5, false);
      placeProp('env_acacia', 410, 36, 0.88, 4.9, true);
      placeProp('env_acacia', 1220, 966, 0.88, 5.2, true);
      placeProp('env_scrub', 340, 958, 0.66, 5.2, true);
      placeProp('env_scrub', 1160, 42, 0.64, 4.9, true);
      break;

    case 'apulia_plains':
      placeProp('env_wheat_sheaf', 320, 36, 0.88, 4.9, false);
      placeProp('env_wheat_sheaf', 1180, 38, 0.90, 4.9, false);
      placeProp('env_wheat_sheaf', 490, 960, 0.88, 5.2, false);
      placeProp('env_wheat_sheaf', 1050, 962, 0.88, 5.2, false);
      placeProp('env_camp_tent', 22, 430, 0.80, 5, false);
      placeProp('env_cypress', 1265, 42, 0.80, 5, true);
      break;

    case 'tuscan_lakeshore':
      for (let x = 100; x <= fw - 100; x += 170) {
        placeProp('env_reeds', x, 932 + ((x * 3) % 26), 0.72, 5.2, true);
      }
      placeProp('env_cypress', 280, 34, 0.88, 4.9, true);
      placeProp('env_cypress', 620, 32, 0.90, 4.9, true);
      placeProp('env_cypress', 1120, 36, 0.86, 4.9, true);
      placeProp('env_olive', 1210, 40, 0.78, 4.9, true);
      break;

    case 'anatolia_valley':
      placeProp('env_camp_tent', 22, 380, 0.82, 5, false);
      placeProp('env_camp_tent', 1574, 450, 0.82, 5, false);
      placeProp('env_cypress', 390, 36, 0.84, 4.9, true);
      placeProp('env_olive', 1160, 964, 0.80, 5.2, true);
      break;

    case 'northern_forest':
      placeProp('env_menhir', 340, 36, 0.86, 4.9, false);
      placeProp('env_menhir', 1250, 960, 0.90, 5.2, false);
      placeProp('env_pine', 260, 38, 0.90, 4.9, true);
      placeProp('env_oak', 1320, 40, 0.86, 4.9, true);
      placeProp('env_pine', 420, 966, 0.90, 5.2, true);
      break;
  }

  return { swayingProps, staticProps };
}
