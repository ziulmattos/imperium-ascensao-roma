import { TERRITORY_BY_ID } from '@/core/dataRegistry';
import type { CampaignState, FactionId } from '@/core/types';

export type VisibilityLevel = 'visible' | 'shrouded';

/**
 * Calcula névoa de guerra para a facção indicada:
 * territórios próprios e adjacentes (a territórios ou exércitos próprios) são visíveis;
 * demais regiões ficam sob névoa cartográfica (geografia visível, guarnições ocultas).
 */
export function computeVisibilityMap(
  state: CampaignState,
  factionId: FactionId = 'rome',
): Record<string, VisibilityLevel> {
  const visibility: Record<string, VisibilityLevel> = {};
  const visibleIds = new Set<string>();

  for (const territory of Object.values(state.territories)) {
    visibility[territory.id] = 'shrouded';
    if (territory.ownerId === factionId) {
      visibleIds.add(territory.id);
      const def = TERRITORY_BY_ID[territory.id];
      if (def) {
        for (const n of def.neighbors) visibleIds.add(n);
      }
    }
  }

  for (const army of Object.values(state.armies)) {
    if (army.factionId === factionId) {
      visibleIds.add(army.territoryId);
      const def = TERRITORY_BY_ID[army.territoryId];
      if (def) {
        for (const n of def.neighbors) visibleIds.add(n);
      }
    }
  }

  for (const id of visibleIds) {
    if (visibility[id] !== undefined) {
      visibility[id] = 'visible';
    }
  }

  return visibility;
}
