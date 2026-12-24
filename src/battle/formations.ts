import { FORMATION_BY_ID } from '@/core/dataRegistry';
import type { FormationDefinition, FormationId, Vec2 } from '@/core/types';

export function getFormationDefinition(id: FormationId): FormationDefinition {
  return FORMATION_BY_ID[id];
}

/**
 * Gera deslocamentos locais `(dx, dy)` (onde +x é a frente da unidade e y é a largura lateral)
 * para representar visualmente os soldados organizados na formação escolhida.
 */
export function getFormationOffsets(formationId: FormationId, count: number): Vec2[] {
  const def = FORMATION_BY_ID[formationId];
  const n = Math.max(1, count);
  const densityScale = n > 26 ? Math.max(0.66, Math.sqrt(24 / n)) : 1;
  const ws = def.widthSpacing * densityScale;
  const ds = def.depthSpacing * densityScale;
  const offsets: Vec2[] = [];

  if (formationId === 'cunha') {
    let placed = 0;
    let row = 0;
    while (placed < n) {
      const rowSize = row + 1;
      for (let i = 0; i < rowSize && placed < n; i++) {
        const y = (i - (rowSize - 1) / 2) * ws;
        const x = (2 - row) * ds * 0.9;
        offsets.push({ x, y });
        placed++;
      }
      row++;
    }
    return offsets;
  }

  if (formationId === 'orbis') {
    if (n === 1) return [{ x: 0, y: 0 }];
    const outerCount = Math.max(1, Math.min(n, Math.ceil(n * 0.65)));
    const innerCount = n - outerCount;
    const outerRadius = Math.max(14, (outerCount * ws) / (2 * Math.PI));
    for (let i = 0; i < outerCount; i++) {
      const a = (i / outerCount) * Math.PI * 2;
      offsets.push({
        x: Math.cos(a) * outerRadius,
        y: Math.sin(a) * outerRadius,
      });
    }
    if (innerCount > 0) {
      const innerRadius = outerRadius * 0.52;
      if (innerCount === 1) {
        offsets.push({ x: 0, y: 0 });
      } else {
        for (let i = 0; i < innerCount; i++) {
          const a = (i / innerCount) * Math.PI * 2 + Math.PI / innerCount;
          offsets.push({
            x: Math.cos(a) * innerRadius,
            y: Math.sin(a) * innerRadius,
          });
        }
      }
    }
    return offsets;
  }

  if (formationId === 'flancos_reforcados') {
    const centerCount = Math.max(2, Math.floor(n * 0.45));
    const flankCount = Math.floor((n - centerCount) / 2);
    const leftCount = flankCount;
    const rightCount = n - centerCount - leftCount;

    const cCols = Math.max(2, Math.ceil(Math.sqrt(centerCount * 2)));
    for (let i = 0; i < centerCount; i++) {
      const row = Math.floor(i / cCols);
      const col = i % cCols;
      const inRow = Math.min(cCols, centerCount - row * cCols);
      offsets.push({
        x: -row * ds * 0.85,
        y: (col - (inRow - 1) / 2) * ws * 0.9,
      });
    }

    const baseHalfWidth = (cCols / 2) * ws + 6 * densityScale;
    for (let i = 0; i < leftCount; i++) {
      const row = Math.floor(i / 2);
      const side = i % 2;
      offsets.push({
        x: 8 * densityScale - row * ds,
        y: -baseHalfWidth - side * ws * 0.85,
      });
    }
    for (let i = 0; i < rightCount; i++) {
      const row = Math.floor(i / 2);
      const side = i % 2;
      offsets.push({
        x: 8 * densityScale - row * ds,
        y: baseHalfWidth + side * ws * 0.85,
      });
    }
    return offsets;
  }

  if (formationId === 'reserva_estrategica') {
    const frontCount = Math.ceil(n * 0.6);
    const backCount = n - frontCount;
    const frontCols = Math.max(2, Math.ceil(frontCount / 2));
    for (let i = 0; i < frontCount; i++) {
      const row = Math.floor(i / frontCols);
      const col = i % frontCols;
      const inRow = Math.min(frontCols, frontCount - row * frontCols);
      offsets.push({
        x: 11 * densityScale - row * 9.5 * densityScale,
        y: (col - (inRow - 1) / 2) * ws,
      });
    }
    const backCols = Math.max(1, Math.ceil(backCount / 2));
    for (let i = 0; i < backCount; i++) {
      const row = Math.floor(i / backCols);
      const col = i % backCols;
      const inRow = Math.min(backCols, backCount - row * backCols);
      offsets.push({
        x: -14 * densityScale - row * 9.5 * densityScale,
        y: (col - (inRow - 1) / 2) * ws * 1.05,
      });
    }
    return offsets;
  }

  // Grade clássica (linha, coluna, defensiva, testudo, falange, escaramuca)
  const cols = Math.max(1, Math.round(Math.sqrt(n * 1.9) * def.columnsRatio));
  const rows = Math.ceil(n / cols);
  for (let i = 0; i < n; i++) {
    const row = Math.floor(i / cols);
    const col = i % cols;
    const inRow = Math.min(cols, n - row * cols);
    const x = ((rows - 1) / 2 - row) * ds;
    const y = (col - (inRow - 1) / 2) * ws;
    offsets.push({ x, y });
  }
  return offsets;
}

export function rotateOffset(offset: Vec2, facingRad: number): Vec2 {
  const cos = Math.cos(facingRad);
  const sin = Math.sin(facingRad);
  return {
    x: offset.x * cos - offset.y * sin,
    y: offset.x * sin + offset.y * cos,
  };
}
