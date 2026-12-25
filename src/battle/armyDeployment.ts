import { BALANCE } from '@/core/dataRegistry';
import { clamp } from '@/core/rng';
import type { BattleState, BattleUnit, DeploymentPresetId, UnitTypeId, Vec2 } from '@/core/types';

export function isCavalryUnitType(typeId: UnitTypeId): boolean {
  return (
    typeId === 'cavalaria' ||
    typeId === 'companheiros_reais' ||
    typeId === 'carros_guerra' ||
    typeId === 'catafractarios'
  );
}

export function isMountedOrBeastType(typeId: UnitTypeId): boolean {
  return isCavalryUnitType(typeId) || typeId === 'elefantes_guerra';
}

export function isSpearUnitType(typeId: UnitTypeId): boolean {
  return typeId === 'lanceiros' || typeId === 'batalhao_sagrado';
}

export function isRangedSupport(unit: BattleUnit): boolean {
  return unit.range > 0;
}

export function isCavalryWing(unit: BattleUnit): boolean {
  return isCavalryUnitType(unit.typeId);
}

export function isFrontLine(unit: BattleUnit): boolean {
  return !isRangedSupport(unit) && !isCavalryWing(unit);
}

/**
 * Ordena a infantaria de frente colocando tropas de choque/pesadas/elite no centro
 * e lanceiros/leves nas bordas da linha principal.
 */
function sortFrontCenterOut(units: BattleUnit[]): BattleUnit[] {
  const priority = (u: BattleUnit): number => {
    if (u.typeId === 'elefantes_guerra') return 0;
    if (u.typeId === 'guarda_pretoriana' || u.typeId === 'guerreiros_jurados') return 1;
    if (u.typeId === 'legionarios') return 2;
    if (u.typeId === 'infantaria_pesada') return 3;
    if (u.typeId === 'infantaria_leve') return 4;
    return 5; // lanceiros e batalhao sagrado nas pontas para proteger contra cavalaria
  };
  const sorted = [...units].sort((a, b) => priority(a) - priority(b));
  const arranged: BattleUnit[] = new Array(sorted.length);
  let left = Math.floor((sorted.length - 1) / 2);
  let right = left + 1;
  for (let i = 0; i < sorted.length; i++) {
    if (i % 2 === 0 && left >= 0) {
      arranged[left] = sorted[i];
      left--;
    } else if (right < sorted.length) {
      arranged[right] = sorted[i];
      right++;
    } else if (left >= 0) {
      arranged[left] = sorted[i];
      left--;
    }
  }
  return arranged;
}

/**
 * Aplica uma disposição tática histórica fechada (ombro a ombro) para o lado indicado.
 * Nunca reordena `battle.units`.
 */
export function applyDeploymentPreset(
  battle: BattleState,
  side: 'player' | 'enemy',
  preset: DeploymentPresetId,
): void {
  const fieldW = battle.fieldWidth;
  const fieldH = battle.fieldHeight;
  const safeTop = 155;
  const safeBottom = fieldH - 215;
  const centerY = (safeTop + safeBottom) / 2;
  const usableSpan = safeBottom - safeTop;

  const minX = side === 'player' ? 95 : fieldW - 535;
  const maxX = side === 'player' ? 535 : fieldW - 95;
  const dir = side === 'player' ? 1 : -1;
  const baseFacing = side === 'player' ? 0 : Math.PI;

  const alive = battle.units.filter(
    (u) => u.side === side && !u.isDestroyed && !u.isRetreated,
  );
  if (alive.length === 0) return;

  const front = sortFrontCenterOut(alive.filter(isFrontLine));
  const ranged = alive.filter(isRangedSupport);
  const cavalry = alive.filter(isCavalryWing);

  const place = (
    u: BattleUnit,
    x: number,
    y: number,
    formation: BattleUnit['formation'],
  ) => {
    u.x = clamp(x, minX, maxX);
    u.y = clamp(y, safeTop, safeBottom);
    u.targetX = u.x;
    u.targetY = u.y;
    u.facing = baseFacing;
    u.desiredFacing = baseFacing;
    u.formation = formation;
    u.waypoints = [];
    u.groupMoveSpeed = null;
  };

  // Se não houver infantaria, cavalaria assume a linha principal
  const mainLine = front.length > 0 ? front : cavalry;
  const wingCav = front.length > 0 ? cavalry : [];

  const placeRangedBehind = (baseBackX: number) => {
    if (ranged.length === 0) return;
    const stepY = clamp((usableSpan - 120) / Math.max(1, ranged.length), 46, 58);
    const totalH = (ranged.length - 1) * stepY;
    ranged.forEach((u, idx) => {
      const y = centerY - totalH / 2 + idx * stepY;
      const siegeExtra = u.typeId === 'maquinas_cerco' ? -24 * dir : 0;
      place(u, baseBackX + siegeExtra, y, 'linha');
    });
  };

  const placeCavalryWings = (wingX: number, frontHalfSpan: number, gap: number) => {
    if (wingCav.length === 0) return;
    const upper: BattleUnit[] = [];
    const lower: BattleUnit[] = [];
    wingCav.forEach((u, idx) => {
      if (idx % 2 === 0) upper.push(u);
      else lower.push(u);
    });
    const wingBase = Math.max(66, frontHalfSpan + gap);
    upper.forEach((u, i) => {
      const y = centerY - wingBase - i * 48;
      place(u, wingX - i * 18 * dir, y, 'cunha');
    });
    lower.forEach((u, i) => {
      const y = centerY + wingBase + i * 48;
      place(u, wingX - i * 18 * dir, y, 'cunha');
    });
  };

  if (preset === 'triplex_acies') {
    const frontX = side === 'player' ? 445 : fieldW - 445;
    const firstCount = Math.ceil(mainLine.length / 2);
    const firstLine = mainLine.slice(0, firstCount);
    const secondLine = mainLine.slice(firstCount);

    const stepY = clamp((usableSpan - 90) / Math.max(1, firstLine.length), 72, 86);
    const halfSpan1 = ((firstLine.length - 1) * stepY) / 2;
    firstLine.forEach((u, idx) => {
      const y = centerY - halfSpan1 + idx * stepY;
      const form = isSpearUnitType(u.typeId)
        ? 'falange'
        : isMountedOrBeastType(u.typeId)
          ? 'cunha'
          : 'linha';
      place(u, frontX, y, form);
    });

    const halfSpan2 = ((secondLine.length - 1) * stepY) / 2;
    const stagger = secondLine.length === firstLine.length ? stepY * 0.45 : 0;
    secondLine.forEach((u, idx) => {
      const y = centerY - halfSpan2 + idx * stepY + (idx % 2 === 0 ? -stagger * 0.4 : stagger * 0.4);
      const form = isSpearUnitType(u.typeId)
        ? 'falange'
        : isMountedOrBeastType(u.typeId)
          ? 'cunha'
          : 'reserva_estrategica';
      place(u, frontX - dir * 74, y, form);
    });

    placeRangedBehind(frontX - dir * 138);
    placeCavalryWings(frontX - dir * 28, halfSpan1, 66);
    return;
  }

  if (preset === 'falange_cerrada') {
    const frontX = side === 'player' ? 395 : fieldW - 395;
    const stepY = clamp((usableSpan - 96) / Math.max(1, mainLine.length), 60, 70);
    const halfSpan = ((mainLine.length - 1) * stepY) / 2;
    mainLine.forEach((u, idx) => {
      const y = centerY - halfSpan + idx * stepY;
      const form = isSpearUnitType(u.typeId)
        ? 'falange'
        : isMountedOrBeastType(u.typeId)
          ? 'cunha'
          : 'defensiva';
      place(u, frontX, y, form);
    });
    placeRangedBehind(frontX - dir * 68);
    placeCavalryWings(frontX - dir * 24, halfSpan, 58);
    return;
  }

  if (preset === 'meia_lua') {
    const frontX = side === 'player' ? 425 : fieldW - 425;
    const stepY = clamp((usableSpan - 90) / Math.max(1, mainLine.length), 66, 78);
    const halfSpan = ((mainLine.length - 1) * stepY) / 2;
    const denom = Math.max(1, mainLine.length - 1);
    mainLine.forEach((u, idx) => {
      const norm = mainLine.length <= 1 ? 0 : (idx / denom) * 2 - 1; // -1..1
      const y = centerY - halfSpan + idx * stepY;
      const curveX = (36 - Math.abs(norm) * Math.abs(norm) * 64) * dir;
      const isEdge = mainLine.length >= 3 && Math.abs(norm) >= 0.72;
      const form = isMountedOrBeastType(u.typeId)
        ? 'cunha'
        : isSpearUnitType(u.typeId)
          ? 'falange'
          : isEdge
            ? 'flancos_reforcados'
            : 'linha';
      place(u, frontX + curveX, y, form);
    });
    placeRangedBehind(frontX - dir * 72);
    placeCavalryWings(frontX + dir * 28, halfSpan, 66);
    return;
  }

  // Preset padrão: 'acies' (Linha Contínua)
  const frontX = side === 'player' ? 425 : fieldW - 425;
  const stepY = clamp((usableSpan - 90) / Math.max(1, mainLine.length), 68, 80);
  const halfSpan = ((mainLine.length - 1) * stepY) / 2;
  mainLine.forEach((u, idx) => {
    const y = centerY - halfSpan + idx * stepY;
    const form = isSpearUnitType(u.typeId)
      ? 'falange'
      : isMountedOrBeastType(u.typeId)
        ? 'cunha'
        : 'linha';
    place(u, frontX, y, form);
  });
  placeRangedBehind(frontX - dir * 72);
  placeCavalryWings(frontX - dir * 18, halfSpan, 66);
}

export interface LineSlot {
  unitId: string;
  x: number;
  y: number;
  facing: number;
}

/**
 * Calcula slots de formação ao longo de um segmento `start -> end` com prévia de direção frontal.
 * Se houver mistura de infantaria/cavalaria com suporte à distância, posiciona atiradores 64px atrás.
 */
export function computeLineFormationSlots(
  units: BattleUnit[],
  start: Vec2,
  end: Vec2,
  bounds?: { minX: number; maxX: number; minY: number; maxY: number },
): LineSlot[] {
  if (units.length === 0) return [];
  const lim = bounds ?? {
    minX: 60,
    maxX: BALANCE.battle.fieldWidth - 60,
    minY: 70,
    maxY: BALANCE.battle.fieldHeight - 70,
  };

  let dx = end.x - start.x;
  let dy = end.y - start.y;
  let segLen = Math.hypot(dx, dy);
  if (segLen < 1) {
    dx = 0;
    dy = 1;
    segLen = 1;
  }
  const tx = dx / segLen;
  const ty = dy / segLen;
  // Normal frontal: arrastar de cima para baixo (+y) -> normal (+x, 0) olhando para a direita
  const nx = ty;
  const ny = -tx;
  const facing = Math.atan2(ny, nx);

  const midX = (start.x + end.x) / 2;
  const midY = (start.y + end.y) / 2;

  const frontMelee = units.filter((u) => !isRangedSupport(u));
  const ranged = units.filter(isRangedSupport);
  const splitRows = frontMelee.length > 0 && ranged.length > 0;

  const sortRow = (row: BattleUnit[]): BattleUnit[] => {
    const inf = sortFrontCenterOut(row.filter((u) => !isCavalryWing(u) && !isRangedSupport(u)));
    const cav = row.filter(isCavalryWing);
    const leftCav = cav.filter((_, i) => i % 2 === 0);
    const rightCav = cav.filter((_, i) => i % 2 === 1);
    const rng = row.filter(isRangedSupport);
    return [...leftCav, ...inf, ...rng, ...rightCav];
  };

  const slots: LineSlot[] = [];
  const placeRow = (row: BattleUnit[], depthOffset: number) => {
    if (row.length === 0) return;
    const minSpacing = 52;
    const span = row.length === 1 ? 0 : Math.max(segLen, (row.length - 1) * minSpacing);
    const step = row.length === 1 ? 0 : span / (row.length - 1);
    const ordered = sortRow(row);

    ordered.forEach((u, idx) => {
      const along = row.length === 1 ? 0 : -span / 2 + idx * step;
      const sx = midX + tx * along + nx * depthOffset;
      const sy = midY + ty * along + ny * depthOffset;
      slots.push({
        unitId: u.id,
        x: clamp(sx, lim.minX, lim.maxX),
        y: clamp(sy, lim.minY, lim.maxY),
        facing,
      });
    });
  };

  if (splitRows) {
    placeRow(frontMelee, 0);
    placeRow(ranged, -64);
  } else {
    placeRow(units, 0);
  }

  return slots;
}

/**
 * Emparelha atacantes corpo a corpo contra inimigos distribuídos ao longo do eixo Y
 * para evitar que todas as coortes convirjam sobre o mesmo alvo.
 */
export function assignFrontLineTargets(
  attackers: BattleUnit[],
  enemies: BattleUnit[],
): Map<string, BattleUnit> {
  const result = new Map<string, BattleUnit>();
  if (attackers.length === 0 || enemies.length === 0) return result;

  const sortedAttackers = [...attackers].sort((a, b) => a.y - b.y);
  const assignedCount = new Map<string, number>();

  for (const attacker of sortedAttackers) {
    let best = enemies[0];
    let bestCost = Infinity;
    for (const enemy of enemies) {
      const d = Math.hypot(attacker.x - enemy.x, attacker.y - enemy.y);
      const count = assignedCount.get(enemy.id) ?? 0;
      const cost = d + Math.abs(attacker.y - enemy.y) * 0.65 + count * 210;
      if (cost < bestCost) {
        bestCost = cost;
        best = enemy;
      }
    }
    result.set(attacker.id, best);
    assignedCount.set(best.id, (assignedCount.get(best.id) ?? 0) + 1);
  }

  return result;
}
