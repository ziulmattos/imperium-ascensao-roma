import { describe, expect, it } from 'vitest';
import { createInitialCampaignState } from '@/core/createInitialState';
import { performDiplomaticAction } from '@/diplomacy/diplomacySystem';
import { checkSenateMissions, performPoliticalAction } from '@/politics/politicsSystem';

describe('Diplomacia e Política', () => {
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
    conquered.territories.cisalpina.ownerId = 'rome';
    const check = checkSenateMissions(conquered);
    expect(check.newlyCompleted.length).toBeGreaterThan(0);
    expect(check.state.factions.rome.treasury).toBeGreaterThan(conquered.factions.rome.treasury);
  });
});
