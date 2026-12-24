import { TERRITORY_BY_ID } from '@/core/dataRegistry';
import type { ArmyState, CampaignState } from '@/core/types';

export function getAdjacentTerritories(territoryId: string): string[] {
  return TERRITORY_BY_ID[territoryId]?.neighbors ?? [];
}

/** Calcula o caminho mais curto entre duas províncias (BFS). */
export function findStrategicPath(fromId: string, toId: string): string[] {
  if (fromId === toId) return [fromId];
  const visited = new Set<string>([fromId]);
  const queue: string[][] = [[fromId]];

  while (queue.length > 0) {
    const path = queue.shift()!;
    const current = path[path.length - 1];
    const neighbors = getAdjacentTerritories(current);

    for (const next of neighbors) {
      if (visited.has(next)) continue;
      const newPath = [...path, next];
      if (next === toId) return newPath;
      visited.add(next);
      queue.push(newPath);
    }
  }

  return [];
}

export interface ReachableDestination {
  territoryId: string;
  isFriendly: boolean;
  isEnemyAtWar: boolean;
  requiresWarDeclaration: boolean;
  isSeaCrossing: boolean;
}

/** Retorna os territórios adjacentes alcançáveis para o exército no turno atual. */
export function getReachableDestinations(
  state: CampaignState,
  army: ArmyState,
): ReachableDestination[] {
  if (army.movementPoints <= 0) return [];
  const def = TERRITORY_BY_ID[army.territoryId];
  if (!def) return [];

  const faction = state.factions[army.factionId];
  const results: ReachableDestination[] = [];

  for (const neighborId of def.neighbors) {
    const target = state.territories[neighborId];
    if (!target) continue;
    const isFriendly = target.ownerId === army.factionId;
    const rel = faction.relations[target.ownerId];
    const isEnemyAtWar = !isFriendly && rel?.status === 'guerra';
    const hasAccess = !isFriendly && (rel?.status === 'alianca' || rel?.militaryAccess);
    const requiresWarDeclaration = !isFriendly && !isEnemyAtWar && !hasAccess;
    const isSeaCrossing = def.seaNeighbors.includes(neighborId);

    results.push({
      territoryId: neighborId,
      isFriendly,
      isEnemyAtWar,
      requiresWarDeclaration,
      isSeaCrossing,
    });
  }

  return results;
}
