import {
  BALANCE,
  BUILDING_BY_ID,
  EVENT_DEFS,
  TERRITORY_BY_ID,
  UNIT_BY_ID,
} from '@/core/dataRegistry';
import { clamp, nextRandom } from '@/core/rng';
import { runStrategicAIForFaction } from '@/ai/strategicAI';
import {
  calculateFactionEconomy,
  recomputeTerritoryMetrics,
} from '@/economy/economySystem';
import {
  addUnitToTerritoryArmy,
  getTerritoryMaxMovement,
} from '@/military/militarySystem';
import { checkSenateMissions, updatePoliticalRank } from '@/politics/politicsSystem';
import { evaluateVictoryConditions } from './victoryEngine';
import type { CampaignState, FactionId, SeasonId, TurnReport } from '@/core/types';

const SEASON_ORDER: SeasonId[] = ['primavera', 'verao', 'outono', 'inverno'];

/**
 * Processa o encerramento de turno seguindo estritamente as 10 etapas:
 * 1. Arrecadação de impostos e comércio
 * 2. Produção de alimentos/recursos
 * 3. Pagamento das tropas e administração/ocupação
 * 4. Consumo de alimentos
 * 5. Crescimento populacional
 * 6. Construções
 * 7. Recrutamento
 * 8. Movimentação e decisões das facções adversárias (IA)
 * 9. Eventos históricos/aleatórios e missões do Senado
 * 10. Revoltas, acontecimentos diplomáticos e condições de vitória/derrota
 */
export function processEndTurn(initialState: CampaignState): CampaignState {
  if (initialState.outcome) return initialState;

  let state: CampaignState = structuredClone(initialState);
  let rngState = state.seed + state.turn * 7919;
  const factionIds: FactionId[] = ['rome', 'carthage', 'gaul'];

  // Etapas 1, 2, 3 e 4: Economia e Alimentos para todas as facções
  const romeEconomy = calculateFactionEconomy(state, 'rome');
  for (const fId of factionIds) {
    const eco = fId === 'rome' ? romeEconomy : calculateFactionEconomy(state, fId);
    state.factions[fId].treasury = Math.max(-500, state.factions[fId].treasury + eco.netBalance);
    state.factions[fId].food = Math.max(0, state.factions[fId].food + eco.foodBalance);
  }

  // Etapa 5: Crescimento populacional, felicidade e lealdade
  let populationDelta = 0;
  for (const territory of Object.values(state.territories)) {
    const ownerFood = state.factions[territory.ownerId].food;
    let growthBonus = 0;
    let prestigeFromBuildings = 0;
    for (const bId of territory.buildings) {
      growthBonus += BUILDING_BY_ID[bId].effects.populationGrowthBonus ?? 0;
      prestigeFromBuildings += BUILDING_BY_ID[bId].effects.prestigeBonus ?? 0;
    }
    const foodFactor = ownerFood > 0 ? 1 : -0.5;
    const growth = Math.round((territory.population * 0.015 + growthBonus * 0.45) * foodFactor);
    const updatedPop = Math.max(800, territory.population + growth);
    if (territory.ownerId === 'rome') {
      populationDelta += updatedPop - territory.population;
      if (prestigeFromBuildings > 0 && state.turn % 2 === 0) {
        state.politics.prestigioMilitar += Math.round(prestigeFromBuildings * 0.25);
      }
    }
    state.territories[territory.id] = recomputeTerritoryMetrics({
      ...territory,
      population: updatedPop,
      turnsSinceConquest: territory.turnsSinceConquest + 1,
    });
  }

  // Etapa 6: Construções
  const completedBuildings: Array<{ territoryName: string; buildingName: string }> = [];
  for (const territory of Object.values(state.territories)) {
    if (!territory.buildingQueue) continue;
    const remaining = territory.buildingQueue.turnsRemaining - 1;
    if (remaining <= 0) {
      const bId = territory.buildingQueue.buildingId;
      const bDef = BUILDING_BY_ID[bId];
      const eff = bDef.effects;
      state.territories[territory.id] = {
        ...territory,
        buildings: [...territory.buildings, bId],
        buildingQueue: null,
        wealth: territory.wealth + (eff.wealthBonus ?? 0),
        agriculture: territory.agriculture + (eff.foodBonus ? Math.round(eff.foodBonus * 0.15) : 0),
        recruitmentCap: territory.recruitmentCap + (eff.recruitmentBonus ?? 0),
        garrisonPower: territory.garrisonPower + (eff.garrisonBonus ?? 0),
        infrastructure: territory.infrastructure + (eff.infrastructureBonus ?? 0),
        happiness: clamp(territory.happiness + (eff.happinessBonus ?? 0), 0, 100),
        loyalty: clamp(territory.loyalty + (eff.loyaltyBonus ?? 0), 0, 100),
      };
      if (territory.ownerId === 'rome') {
        state.politics.buildingsCompletedTotal += 1;
        state.politics.prestigioMilitar += eff.prestigeBonus ?? 2;
        completedBuildings.push({
          territoryName: TERRITORY_BY_ID[territory.id]?.name ?? territory.id,
          buildingName: bDef.name,
        });
      }
    } else {
      state.territories[territory.id] = {
        ...territory,
        buildingQueue: { ...territory.buildingQueue, turnsRemaining: remaining },
      };
    }
  }

  // Etapa 7: Recrutamento
  const completedRecruits: Array<{ territoryName: string; unitName: string }> = [];
  for (const territory of Object.values(state.territories)) {
    if (territory.recruitQueue.length === 0) continue;
    const stillQueued = [];
    for (const item of territory.recruitQueue) {
      if (item.turnsRemaining - 1 <= 0) {
        state = addUnitToTerritoryArmy(state, territory.id, territory.ownerId, item.unitTypeId);
        if (territory.ownerId === 'rome') {
          completedRecruits.push({
            territoryName: TERRITORY_BY_ID[territory.id]?.name ?? territory.id,
            unitName: UNIT_BY_ID[item.unitTypeId].name,
          });
        }
      } else {
        stillQueued.push({ ...item, turnsRemaining: item.turnsRemaining - 1 });
      }
    }
    state.territories[territory.id] = {
      ...state.territories[territory.id],
      recruitQueue: stillQueued,
    };
  }

  // Etapa 8: Movimentação e decisões das facções adversárias (IA)
  const enemyActions: string[] = [];
  for (const aiFaction of ['carthage', 'gaul'] as FactionId[]) {
    if (state.pendingBattle) break;
    const aiResult = runStrategicAIForFaction(state, aiFaction, rngState);
    state = aiResult.state;
    rngState = aiResult.rngState;
    enemyActions.push(...aiResult.actions);
  }

  // Etapa 9: Eventos históricos/aleatórios e missões do Senado
  const eventsAndDiplomacy: string[] = [];
  const missionRes = checkSenateMissions(state);
  state = missionRes.state;
  const missionsCompleted = missionRes.newlyCompleted;

  if (!state.pendingBattle && !state.pendingEvent && state.turn >= 2) {
    const r = nextRandom(rngState);
    rngState = r.nextState;
    if (r.value < 0.42) {
      const candidates = EVENT_DEFS.filter((e) => !state.seenEventIds.includes(e.id));
      const pool = candidates.length > 0 ? candidates : EVENT_DEFS;
      const pick = nextRandom(rngState);
      rngState = pick.nextState;
      const chosenEvent = pool[Math.floor(pick.value * pool.length)];
      state.pendingEvent = chosenEvent;
      eventsAndDiplomacy.push(`Novo evento: ${chosenEvent.title}`);
    }
  }

  // Etapa 10: Revoltas, diplomacia, avanço de estação e vitória/derrota
  const revolts: string[] = [];
  for (const territory of Object.values(state.territories)) {
    if (territory.revoltRisk >= BALANCE.economy.revoltTriggerThreshold) {
      const r = nextRandom(rngState);
      rngState = r.nextState;
      if (r.value < 0.45) {
        const loss = Math.max(40, Math.round(territory.wealth * 0.15));
        state.territories[territory.id] = {
          ...territory,
          happiness: clamp(territory.happiness - 10, 5, 100),
          loyalty: clamp(territory.loyalty - 12, 5, 100),
          garrisonPower: Math.max(40, territory.garrisonPower - 35),
          wealth: Math.max(80, territory.wealth - loss),
        };
        const tName = TERRITORY_BY_ID[territory.id]?.name ?? territory.id;
        revolts.push(`Agitação popular em ${tName}! Guarnição e tesouro local sofreram perdas.`);
        if (territory.ownerId === 'rome') {
          state.politics.popularidade = clamp(state.politics.popularidade - 6, 0, 100);
        }
      }
    }
  }

  // Se o tesouro romano ficar negativo, reduz moral/lealdade das tropas
  if (state.factions.rome.treasury < 0) {
    state.politics.lealdadeTropas = clamp(state.politics.lealdadeTropas - 10, 0, 100);
    eventsAndDiplomacy.push('Tesouro negativo! A moral e a lealdade das legiões estão caindo.');
  }

  // Atualizar prosperidade econômica
  state.politics.prosperidadeEconomica = clamp(
    50 + Math.round(romeEconomy.netBalance / 18),
    10,
    100,
  );
  state.politics.usedActionsThisTurn = [];
  state = updatePoliticalRank(state);

  // Avançar estação e ano
  const seasonIdx = SEASON_ORDER.indexOf(state.season);
  const nextSeasonIdx = (seasonIdx + 1) % 4;
  const nextSeason = SEASON_ORDER[nextSeasonIdx];
  const nextYearBC = nextSeasonIdx === 0 ? Math.max(1, state.yearBC - 1) : state.yearBC;

  // Regenerar movimento dos exércitos e reduzir fadiga
  const nextArmies = { ...state.armies };
  for (const army of Object.values(nextArmies)) {
    const maxMove = getTerritoryMaxMovement(state, army.territoryId);
    nextArmies[army.id] = {
      ...army,
      movementPoints: maxMove,
      maxMovementPoints: maxMove,
      units: army.units.map((u) => ({
        ...u,
        fatigue: 0,
        morale: Math.min(UNIT_BY_ID[u.typeId].morale + 6, u.morale + 8),
      })),
    };
  }
  state.armies = nextArmies;

  const victoryCheck = evaluateVictoryConditions(state, true);
  state.romeHoldTurns = victoryCheck.romeHoldTurns;
  state.outcome = victoryCheck.outcome;

  const report: TurnReport = {
    turn: state.turn,
    yearBC: state.yearBC,
    season: state.season,
    economy: romeEconomy,
    populationDelta,
    completedBuildings,
    completedRecruits,
    enemyActions,
    eventsAndDiplomacy,
    revolts,
    missionsCompleted,
  };

  state.turn += 1;
  state.season = nextSeason;
  state.yearBC = nextYearBC;
  state.lastTurnReport = report;
  state.seed = rngState;

  return state;
}
