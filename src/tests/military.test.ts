import { describe, expect, it } from 'vitest';
import { createInitialCampaignState } from '@/core/createInitialState';
import { UNIT_BY_ID } from '@/core/dataRegistry';
import {
  canRecruitUnit,
  mergeArmiesInTerritory,
  moveArmyToTerritory,
  recruitUnitInTerritory,
  renameArmyGeneral,
  splitArmy,
} from '@/military/militarySystem';
import type { FactionId, UnitTypeId } from '@/core/types';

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

  it('restringe recrutamento das 6 unidades de elite exclusivas e as posiciona nos exércitos iniciais', () => {
    const state = createInitialCampaignState('legado');

    expect(canRecruitUnit(state, 'roma', 'guarda_pretoriana').ok).toBe(true);
    expect(canRecruitUnit(state, 'roma', 'batalhao_sagrado').ok).toBe(false);
    expect(canRecruitUnit(state, 'roma', 'guerreiros_jurados').ok).toBe(false);
    expect(canRecruitUnit(state, 'roma', 'companheiros_reais').ok).toBe(false);
    expect(canRecruitUnit(state, 'roma', 'carros_guerra').ok).toBe(false);
    expect(canRecruitUnit(state, 'roma', 'catafractarios').ok).toBe(false);

    const elites: Array<{ id: UnitTypeId; faction: FactionId }> = [
      { id: 'guarda_pretoriana', faction: 'rome' },
      { id: 'batalhao_sagrado', faction: 'carthage' },
      { id: 'guerreiros_jurados', faction: 'gaul' },
      { id: 'companheiros_reais', faction: 'macedon' },
      { id: 'carros_guerra', faction: 'egypt' },
      { id: 'catafractarios', faction: 'seleucid' },
    ];

    for (const elite of elites) {
      expect(UNIT_BY_ID[elite.id].exclusiveFaction).toBe(elite.faction);
      const found = Object.values(state.armies).some(
        (army) =>
          army.factionId === elite.faction && army.units.some((u) => u.typeId === elite.id),
      );
      expect(found).toBe(true);
    }
  });
});
