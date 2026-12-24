import { describe, expect, it } from 'vitest';
import { createInitialCampaignState } from '@/core/createInitialState';
import { ALL_FACTION_IDS, TERRITORY_BY_ID, TERRITORY_DEFS } from '@/core/dataRegistry';
import { performDiplomaticAction } from '@/diplomacy/diplomacySystem';
import { moveArmyToTerritory } from '@/military/militarySystem';
import { checkSenateMissions, performPoliticalAction } from '@/politics/politicsSystem';

describe('Diplomacia, Política e Mapa Histórico de 14 Regiões', () => {
  it('permite enviar presentes, melhorar relação e negociar comércio com a Gália', () => {
    const state = createInitialCampaignState('legado');
    const gift = performDiplomaticAction(state, 'gaul', 'sendGift');
    expect(gift.accepted).toBe(true);
    expect(gift.state.factions.rome.relations.gaul.score).toBeGreaterThan(
      state.factions.rome.relations.gaul.score,
    );

    const trade = performDiplomaticAction(gift.state, 'gaul', 'tradeAgreement');
    expect(trade.accepted).toBe(true);
    expect(trade.state.factions.rome.relations.gaul.tradeAgreement).toBe(true);
  });

  it('permite declarar guerra e impede ações incompatíveis em guerra', () => {
    const state = createInitialCampaignState('legado');
    const war = performDiplomaticAction(state, 'gaul', 'declareWar');
    expect(war.accepted).toBe(true);
    expect(war.state.factions.rome.relations.gaul.status).toBe('guerra');

    const tradeInWar = performDiplomaticAction(war.state, 'gaul', 'tradeAgreement');
    expect(tradeInWar.accepted).toBe(false);
  });

  it('executa ações políticas e conclui missões do Senado ao cumprir objetivos', () => {
    const state = createInitialCampaignState('legado');
    const games = performPoliticalAction(state, 'hold_games');
    expect(games.ok).toBe(true);
    expect(games.state.politics.popularidade).toBeGreaterThan(state.politics.popularidade);
    // Bloqueia repetição no mesmo turno
    expect(performPoliticalAction(games.state, 'hold_games').ok).toBe(false);

    const conquered = structuredClone(games.state);
    conquered.territories.galia.ownerId = 'rome';
    const check = checkSenateMissions(conquered);
    expect(check.newlyCompleted.length).toBeGreaterThan(0);
    expect(check.state.factions.rome.treasury).toBeGreaterThan(conquered.factions.rome.treasury);
  });

  it('carrega as 14 regiões históricas, 6 facções e grafo totalmente conectado e simétrico', () => {
    expect(TERRITORY_DEFS).toHaveLength(14);
    expect(ALL_FACTION_IDS).toHaveLength(6);

    const visited = new Set<string>(['roma']);
    const queue = ['roma'];
    while (queue.length > 0) {
      const cur = queue.shift()!;
      const def = TERRITORY_BY_ID[cur];
      expect(def).toBeDefined();
      for (const nId of def.neighbors) {
        expect(TERRITORY_BY_ID[nId]?.neighbors).toContain(cur);
        if (!visited.has(nId)) {
          visited.add(nId);
          queue.push(nId);
        }
      }
      for (const sId of def.seaNeighbors) {
        expect(def.neighbors).toContain(sId);
        expect(TERRITORY_BY_ID[sId]?.seaNeighbors).toContain(cur);
      }
    }
    expect(visited.size).toBe(14);
    expect(TERRITORY_BY_ID.dacia.isCoastal).toBe(false);
    expect(TERRITORY_BY_ID.mesopotamia.isCoastal).toBe(false);
  });

  it('resolve batalhas IA vs IA automaticamente sem abrir pendingBattle para o jogador', () => {
    const state = createInitialCampaignState('legado');
    // Egito e Império Selêucida iniciam em guerra pelas Guerras Sírias
    expect(state.factions.egypt.relations.seleucid.status).toBe('guerra');
    const res = moveArmyToTerritory(state, 'army_seleucid_1', 'judeia', false);
    expect(res.ok).toBe(true);
    expect(res.battleTriggered).toBe(false);
    expect(res.state.pendingBattle).toBeNull();
  });
});
