import { RANKS, SENATE_MISSION_DEFS } from '@/core/dataRegistry';
import { clamp } from '@/core/rng';
import type { CampaignState, GameEventDefinition } from '@/core/types';

export function getRankForPrestige(prestige: number) {
  let current = RANKS[0];
  for (const r of RANKS) {
    if (prestige >= r.minPrestige) current = r;
  }
  return current;
}

export function getNextRank(currentRankId: string) {
  const idx = RANKS.findIndex((r) => r.id === currentRankId);
  if (idx < 0 || idx >= RANKS.length - 1) return null;
  return RANKS[idx + 1];
}

export function updatePoliticalRank(state: CampaignState): CampaignState {
  const rank = getRankForPrestige(state.politics.prestigioMilitar);
  if (rank.id === state.politics.rankId) return state;
  return {
    ...state,
    politics: {
      ...state.politics,
      rankId: rank.id,
    },
  };
}

export function checkSenateMissions(state: CampaignState): {
  state: CampaignState;
  newlyCompleted: string[];
} {
  let working = state;
  const newlyCompleted: string[] = [];
  const romeCount = Object.values(working.territories).filter((t) => t.ownerId === 'rome').length;

  const updatedMissions = working.politics.missions.map((ms) => {
    if (ms.completed) return ms;
    const def = SENATE_MISSION_DEFS.find((d) => d.id === ms.id);
    if (!def) return ms;

    let done = false;
    if (def.targetType === 'own_territory') {
      done = working.territories[String(def.targetValue)]?.ownerId === 'rome';
    } else if (def.targetType === 'build_any') {
      done = working.politics.buildingsCompletedTotal >= Number(def.targetValue);
    } else if (def.targetType === 'territory_count') {
      done = romeCount >= Number(def.targetValue);
    } else if (def.targetType === 'treasury_min') {
      done = working.factions.rome.treasury >= Number(def.targetValue);
    }

    if (done) {
      newlyCompleted.push(`${def.title} (+${def.rewardTreasury} den., +${def.rewardPrestige} prestígio)`);
      working = {
        ...working,
        factions: {
          ...working.factions,
          rome: {
            ...working.factions.rome,
            treasury: working.factions.rome.treasury + def.rewardTreasury,
          },
        },
        politics: {
          ...working.politics,
          prestigioMilitar: working.politics.prestigioMilitar + def.rewardPrestige,
          influenciaSenado: clamp(working.politics.influenciaSenado + def.rewardSenate, 0, 100),
        },
      };
      return { ...ms, completed: true, rewarded: true };
    }
    return ms;
  });

  return {
    newlyCompleted,
    state: updatePoliticalRank({
      ...working,
      politics: {
        ...working.politics,
        missions: updatedMissions,
      },
    }),
  };
}

export type PoliticalActionId = 'hold_games' | 'senate_speech' | 'reward_legions';

export function performPoliticalAction(
  state: CampaignState,
  action: PoliticalActionId,
): { state: CampaignState; ok: boolean; message: string } {
  if (state.politics.usedActionsThisTurn.includes(action)) {
    return { state, ok: false, message: 'Esta ação já foi realizada neste turno.' };
  }
  const rome = state.factions.rome;

  if (action === 'hold_games') {
    if (rome.treasury < 220) return { state, ok: false, message: 'Tesouro insuficiente (220 den.).' };
    const nextTerritories = { ...state.territories };
    for (const t of Object.values(nextTerritories)) {
      if (t.ownerId === 'rome') {
        nextTerritories[t.id] = {
          ...t,
          happiness: clamp(t.happiness + 10, 0, 100),
          loyalty: clamp(t.loyalty + 6, 0, 100),
        };
      }
    }
    return {
      ok: true,
      message: 'Jogos públicos celebrados! A popularidade e a satisfação provincial aumentaram.',
      state: updatePoliticalRank({
        ...state,
        territories: nextTerritories,
        factions: { ...state.factions, rome: { ...rome, treasury: rome.treasury - 220 } },
        politics: {
          ...state.politics,
          popularidade: clamp(state.politics.popularidade + 12, 0, 100),
          prestigioMilitar: state.politics.prestigioMilitar + 6,
          usedActionsThisTurn: [...state.politics.usedActionsThisTurn, action],
        },
      }),
    };
  }

  if (action === 'senate_speech') {
    if (rome.treasury < 100) return { state, ok: false, message: 'Tesouro insuficiente (100 den.).' };
    return {
      ok: true,
      message: 'Seu discurso ressoou na Cúria Romana e fortaleceu seu apoio senatorial.',
      state: {
        ...state,
        factions: { ...state.factions, rome: { ...rome, treasury: rome.treasury - 100 } },
        politics: {
          ...state.politics,
          influenciaSenado: clamp(state.politics.influenciaSenado + 10, 0, 100),
          reputacaoDiplomatica: clamp(state.politics.reputacaoDiplomatica + 4, 0, 100),
          usedActionsThisTurn: [...state.politics.usedActionsThisTurn, action],
        },
      },
    };
  }

  if (rome.treasury < 200) return { state, ok: false, message: 'Tesouro insuficiente (200 den.).' };
  const nextArmies = { ...state.armies };
  for (const army of Object.values(nextArmies)) {
    if (army.factionId === 'rome') {
      nextArmies[army.id] = {
        ...army,
        general: { ...army.general, loyalty: clamp(army.general.loyalty + 8, 0, 100) },
        units: army.units.map((u) => ({ ...u, morale: clamp(u.morale + 10, 0, 100) })),
      };
    }
  }
  return {
    ok: true,
    message: 'Donativo distribuído às legiões! Moral e lealdade das tropas reforçados.',
    state: updatePoliticalRank({
      ...state,
      armies: nextArmies,
      factions: { ...state.factions, rome: { ...rome, treasury: rome.treasury - 200 } },
      politics: {
        ...state.politics,
        lealdadeTropas: clamp(state.politics.lealdadeTropas + 10, 0, 100),
        prestigioMilitar: state.politics.prestigioMilitar + 5,
        usedActionsThisTurn: [...state.politics.usedActionsThisTurn, action],
      },
    }),
  };
}

export function resolveEventChoice(
  state: CampaignState,
  event: GameEventDefinition,
  choiceId: string,
): { state: CampaignState; message: string } {
  const choice = event.choices.find((c) => c.id === choiceId);
  if (!choice) return { state: { ...state, pendingEvent: null }, message: '' };

  const fx = choice.effects;
  let working: CampaignState = {
    ...state,
    pendingEvent: null,
    seenEventIds: [...state.seenEventIds, event.id],
    factions: {
      ...state.factions,
      rome: {
        ...state.factions.rome,
        treasury: Math.max(0, state.factions.rome.treasury + (fx.treasury ?? 0)),
        food: Math.max(0, state.factions.rome.food + (fx.food ?? 0)),
      },
    },
    politics: {
      ...state.politics,
      prestigioMilitar: Math.max(0, state.politics.prestigioMilitar + (fx.prestige ?? 0)),
      popularidade: clamp(state.politics.popularidade + (fx.popularity ?? 0), 0, 100),
      influenciaSenado: clamp(state.politics.influenciaSenado + (fx.senateInfluence ?? 0), 0, 100),
      lealdadeTropas: clamp(state.politics.lealdadeTropas + (fx.troopLoyalty ?? 0), 0, 100),
      reputacaoDiplomatica: clamp(state.politics.reputacaoDiplomatica + (fx.diplomaticRep ?? 0), 0, 100),
      prosperidadeEconomica: clamp(state.politics.prosperidadeEconomica + (fx.prosperity ?? 0), 0, 100),
    },
  };

  if (fx.romeHappiness && working.territories.roma) {
    working = {
      ...working,
      territories: {
        ...working.territories,
        roma: {
          ...working.territories.roma,
          happiness: clamp(working.territories.roma.happiness + fx.romeHappiness, 0, 100),
        },
      },
    };
  }

  if (fx.armyXp) {
    const nextArmies = { ...working.armies };
    for (const army of Object.values(nextArmies)) {
      if (army.factionId === 'rome') {
        nextArmies[army.id] = {
          ...army,
          units: army.units.map((u) => ({ ...u, experience: Math.min(5, u.experience + fx.armyXp!) })),
        };
      }
    }
    working = { ...working, armies: nextArmies };
  }

  if (fx.allRelations) {
    const nextRels = { ...working.factions.rome.relations };
    for (const key of Object.keys(nextRels)) {
      nextRels[key] = {
        ...nextRels[key],
        score: clamp(nextRels[key].score + fx.allRelations, -100, 100),
      };
    }
    working = {
      ...working,
      factions: {
        ...working.factions,
        rome: { ...working.factions.rome, relations: nextRels },
      },
    };
  }

  return {
    state: updatePoliticalRank(working),
    message: `${event.title}: ${choice.label} (${choice.effectSummary}).`,
  };
}
