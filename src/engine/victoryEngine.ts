import { BALANCE } from '@/core/dataRegistry';
import type { CampaignOutcome, CampaignState } from '@/core/types';

export function countRomeTerritories(state: CampaignState): number {
  return Object.values(state.territories).filter((t) => t.ownerId === 'rome').length;
}

/**
 * Avalia condições de vitória e derrota do MVP:
 * - Derrota: perda do território de Roma.
 * - Vitória: controlar >= 6 dos 8 territórios e manter Roma por 3 turnos consecutivos,
 *   ou dominar todos os 8 territórios sem exércitos rivais remanescentes.
 */
export function evaluateVictoryConditions(
  state: CampaignState,
  advanceHoldCounter: boolean,
): { outcome: CampaignOutcome | null; romeHoldTurns: number } {
  const romeOwner = state.territories.roma?.ownerId;
  if (romeOwner !== 'rome') {
    return {
      romeHoldTurns: 0,
      outcome: {
        status: 'defeat',
        reason: 'rome_lost',
        summary: 'Roma caiu diante de seus inimigos. A República não resistiu à invasão.',
      },
    };
  }

  const romeCount = countRomeTerritories(state);
  const enemyArmies = Object.values(state.armies).filter((a) => a.factionId !== 'rome').length;

  if (romeCount >= BALANCE.victory.totalTerritories && enemyArmies === 0) {
    return {
      romeHoldTurns: Math.max(state.romeHoldTurns, BALANCE.victory.romeHoldTurnsRequired),
      outcome: {
        status: 'victory',
        reason: 'total_supremacy',
        summary: `Todas as ${BALANCE.victory.totalTerritories} regiões do Mediterrâneo foram unificadas sob a Águia de Roma!`,
      },
    };
  }

  if (romeCount >= BALANCE.victory.territoriesRequired) {
    const nextHold = advanceHoldCounter
      ? state.romeHoldTurns + 1
      : Math.max(1, state.romeHoldTurns);
    if (nextHold >= BALANCE.victory.romeHoldTurnsRequired) {
      return {
        romeHoldTurns: nextHold,
        outcome: {
          status: 'victory',
          reason: 'territories_held',
          summary: `Roma manteve ${romeCount} províncias e a sede imperial por ${nextHold} turnos consecutivos. O Império triunfou!`,
        },
      };
    }
    return { outcome: null, romeHoldTurns: nextHold };
  }

  return { outcome: null, romeHoldTurns: 0 };
}
