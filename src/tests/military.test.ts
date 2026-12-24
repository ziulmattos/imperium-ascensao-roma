import { describe, expect, it } from 'vitest';
import { createInitialCampaignState } from '@/core/createInitialState';
import {
  mergeArmiesInTerritory,
  moveArmyToTerritory,
  recruitUnitInTerritory,
  renameArmyGeneral,
  splitArmy,
} from '@/military/militarySystem';

describe('Sistema Militar', () => {
  it('recruta tropas em território romano e desconta o tesouro', () => {
    const state = createInitialCampaignState('legado');
    const before = state.factions.rome.treasury;
    const res = recruitUnitInTerritory(state, 'roma', 'legionarios');
    expect(res.ok).toBe(true);
    expect(res.state.factions.rome.treasury).toBe(before - 260);
    expect(res.state.territories.roma.recruitQueue).toHaveLength(1);
  });

  it('move exército para território amigo adjacente e consome ponto de movimento', () => {
    const state = createInitialCampaignState('legado');
    state.territories.galia.ownerId = 'rome';
    const res = moveArmyToTerritory(state, 'army_rome_1', 'galia');
    expect(res.ok).toBe(true);
    expect(res.battleTriggered).toBe(false);
    expect(res.state.armies.army_rome_1.territoryId).toBe('galia');
    expect(res.state.armies.army_rome_1.movementPoints).toBe(1);
  });

  it('bloqueia movimento sem pontos restantes e dispara batalha ao atacar Norte da África (Cartago)', () => {
    const state = createInitialCampaignState('legado');
    const zeroMove = structuredClone(state);
    zeroMove.armies.army_rome_2.movementPoints = 0;
    expect(moveArmyToTerritory(zeroMove, 'army_rome_2', 'cartago').ok).toBe(false);

    const attack = moveArmyToTerritory(state, 'army_rome_2', 'cartago');
    expect(attack.ok).toBe(true);
    expect(attack.battleTriggered).toBe(true);
    expect(attack.state.pendingBattle?.territoryId).toBe('cartago');
  });

  it('divide e reúne legiões no mesmo território e nomeia generais', () => {
    const state = createInitialCampaignState('legado');
    const renamed = renameArmyGeneral(state, 'army_rome_1', 'Cipião Africano');
    expect(renamed.armies.army_rome_1.general.name).toBe('Cipião Africano');

    const splitRes = splitArmy(renamed, 'army_rome_1');
    expect(splitRes.ok).toBe(true);
    expect(splitRes.newArmyId).toBeDefined();
    expect(Object.keys(splitRes.state.armies).length).toBe(Object.keys(state.armies).length + 1);

    const merged = mergeArmiesInTerritory(splitRes.state, 'army_rome_1', splitRes.newArmyId!);
    expect(merged.ok).toBe(true);
    expect(merged.state.armies.army_rome_1.units.length).toBe(state.armies.army_rome_1.units.length);
  });
});
