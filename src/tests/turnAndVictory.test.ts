import { describe, expect, it } from 'vitest';
import { createInitialCampaignState } from '@/core/createInitialState';
import { processEndTurn } from '@/engine/turnEngine';
import { evaluateVictoryConditions } from '@/engine/victoryEngine';
import { startBuildingConstruction } from '@/economy/economySystem';
import { recruitUnitInTerritory } from '@/military/militarySystem';

describe('Sistema de Turnos e Condições de Vitória/Derrota', () => {
  it('avança estação, conclui recrutamento e gera relatório sazonal completo', () => {
    let state = createInitialCampaignState('legado');
    state = recruitUnitInTerritory(state, 'roma', 'infantaria_leve').state;
    state = startBuildingConstruction(state, 'roma', 'fazendas').state; // 1 turno

    const next = processEndTurn(state);
    expect(next.turn).toBe(2);
    expect(next.season).toBe('verao');
    expect(next.yearBC).toBe(264);
    expect(next.lastTurnReport).not.toBeNull();
    expect(next.lastTurnReport?.completedBuildings.some((b) => b.buildingName === 'Fazendas')).toBe(true);
    expect(next.lastTurnReport?.completedRecruits.some((r) => r.unitName === 'Infantaria Leve')).toBe(true);
  });

  it('declara derrota imediata caso Roma seja perdida', () => {
    const state = createInitialCampaignState('legado');
    state.territories.roma.ownerId = 'carthage';
    const res = evaluateVictoryConditions(state, true);
    expect(res.outcome?.status).toBe('defeat');
    expect(res.outcome?.reason).toBe('rome_lost');
  });

  it('exige 10 territórios e manter Roma por 3 turnos consecutivos para vitória', () => {
    const state = createInitialCampaignState('legado');
    for (const id of [
      'galia',
      'hispania',
      'britania',
      'germania',
      'dacia',
      'macedonia',
      'grecia',
      'cartago',
      'egito',
    ]) {
      state.territories[id].ownerId = 'rome';
    }

    const t1 = evaluateVictoryConditions(state, true);
    expect(t1.outcome).toBeNull();
    expect(t1.romeHoldTurns).toBe(1);

    state.romeHoldTurns = t1.romeHoldTurns;
    const t2 = evaluateVictoryConditions(state, true);
    expect(t2.outcome).toBeNull();
    expect(t2.romeHoldTurns).toBe(2);

    state.romeHoldTurns = t2.romeHoldTurns;
    const t3 = evaluateVictoryConditions(state, true);
    expect(t3.outcome?.status).toBe('victory');
    expect(t3.romeHoldTurns).toBe(3);
  });
});
