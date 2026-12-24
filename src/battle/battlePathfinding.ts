import { clamp } from '@/core/rng';
import type { BattleTerrainFeature, Vec2 } from '@/core/types';

export const GRID_COLS = 40;
export const GRID_ROWS = 24;

export function getTerrainAt(
  features: BattleTerrainFeature[],
  x: number,
  y: number,
): {
  elevation: number;
  inForest: boolean;
  inRiver: boolean;
  inFord: boolean;
  blocked: boolean;
  cost: number;
} {
  let elevation = 0;
  let inForest = false;
  let inRiver = false;
  let inFord = false;
  let blocked = false;

  for (const f of features) {
    const dx = (x - f.x) / Math.max(1, f.radiusX);
    const dy = (y - f.y) / Math.max(1, f.radiusY);
    const distSq = dx * dx + dy * dy;
    if (distSq <= 1) {
      if (f.type === 'colina') elevation = Math.max(elevation, f.elevation * (1 - distSq * 0.4));
      if (f.type === 'floresta') inForest = true;
      if (f.type === 'rio') inRiver = true;
      if (f.type === 'vau') inFord = true;
      if (f.type === 'rochedo') blocked = true;
    }
  }

  let cost = 1.0;
  if (elevation > 0.25) cost = Math.max(cost, 1.25);
  if (inForest) cost = Math.max(cost, 1.35);
  if (inRiver && !inFord) cost = Math.max(cost, 2.2);
  if (inFord) cost = 1.35;
  if (blocked) cost = 999;

  return { elevation, inForest, inRiver: inRiver && !inFord, inFord, blocked, cost };
}

/** Pathfinding A* sobre grade tática `40x24` respeitando relevo, rios e obstáculos. */
export function findBattlePath(
  features: BattleTerrainFeature[],
  fieldWidth: number,
  fieldHeight: number,
  start: Vec2,
  goal: Vec2,
): Vec2[] {
  const cellW = fieldWidth / GRID_COLS;
  const cellH = fieldHeight / GRID_ROWS;

  const toCell = (p: Vec2) => ({
    cx: clamp(Math.floor(p.x / cellW), 0, GRID_COLS - 1),
    cy: clamp(Math.floor(p.y / cellH), 0, GRID_ROWS - 1),
  });
  const toWorld = (cx: number, cy: number): Vec2 => ({
    x: (cx + 0.5) * cellW,
    y: (cy + 0.5) * cellH,
  });

  const s = toCell(start);
  const g = toCell(goal);
  if (s.cx === g.cx && s.cy === g.cy) return [goal];

  const key = (cx: number, cy: number) => cy * GRID_COLS + cx;
  const openSet = new Set<number>([key(s.cx, s.cy)]);
  const cameFrom = new Map<number, number>();
  const gScore = new Map<number, number>([[key(s.cx, s.cy), 0]]);
  const fScore = new Map<number, number>([
    [key(s.cx, s.cy), Math.hypot(g.cx - s.cx, g.cy - s.cy)],
  ]);

  const dirs = [
    [1, 0, 1],
    [-1, 0, 1],
    [0, 1, 1],
    [0, -1, 1],
    [1, 1, 1.41],
    [1, -1, 1.41],
    [-1, 1, 1.41],
    [-1, -1, 1.41],
  ];

  let bestNode = key(s.cx, s.cy);
  let bestDist = Infinity;
  let iterations = 0;

  while (openSet.size > 0 && iterations < 600) {
    iterations++;
    let current = -1;
    let lowestF = Infinity;
    for (const k of openSet) {
      const f = fScore.get(k) ?? Infinity;
      if (f < lowestF) {
        lowestF = f;
        current = k;
      }
    }
    if (current < 0) break;

    const ccx = current % GRID_COLS;
    const ccy = Math.floor(current / GRID_COLS);
    const distGoal = Math.hypot(g.cx - ccx, g.cy - ccy);
    if (distGoal < bestDist) {
      bestDist = distGoal;
      bestNode = current;
    }

    if (ccx === g.cx && ccy === g.cy) {
      bestNode = current;
      break;
    }

    openSet.delete(current);

    for (const [dx, dy, moveLen] of dirs) {
      const nx = ccx + dx;
      const ny = ccy + dy;
      if (nx < 0 || ny < 0 || nx >= GRID_COLS || ny >= GRID_ROWS) continue;

      const worldPt = toWorld(nx, ny);
      const terrain = getTerrainAt(features, worldPt.x, worldPt.y);
      if (terrain.blocked) continue;

      const nKey = key(nx, ny);
      const tentativeG = (gScore.get(current) ?? Infinity) + moveLen * terrain.cost;
      if (tentativeG < (gScore.get(nKey) ?? Infinity)) {
        cameFrom.set(nKey, current);
        gScore.set(nKey, tentativeG);
        fScore.set(nKey, tentativeG + Math.hypot(g.cx - nx, g.cy - ny));
        openSet.add(nKey);
      }
    }
  }

  const rawPath: Vec2[] = [];
  let cursor: number | undefined = bestNode;
  while (cursor !== undefined && cursor !== key(s.cx, s.cy)) {
    rawPath.push(toWorld(cursor % GRID_COLS, Math.floor(cursor / GRID_COLS)));
    cursor = cameFrom.get(cursor);
  }
  rawPath.reverse();
  if (rawPath.length > 0) {
    rawPath[rawPath.length - 1] = {
      x: clamp(goal.x, 40, fieldWidth - 40),
      y: clamp(goal.y, 40, fieldHeight - 40),
    };
  }
  return rawPath.length > 0 ? rawPath : [goal];
}
