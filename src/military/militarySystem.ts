import { BUILDING_BY_ID, FACTION_BY_ID, TERRITORY_BY_ID, UNIT_BY_ID } from '@/core/dataRegistry';
import { makeUnit } from '@/core/createInitialState';
import { nextRandom } from '@/core/rng';
import type {
  ArmyPosture,
  ArmyState,
  CampaignState,
  FactionId,
  UnitTypeId,
  WeatherType,
} from '@/core/types';

export function getArmyTotalSoldiers(army: ArmyState): number {
  return army.units.reduce((sum, u) => sum + u.soldiers, 0);
}

export function getArmyPower(army: ArmyState): number {
  return army.units.reduce((sum, u) => {
    const def = UNIT_BY_ID[u.typeId];
    const ratio = u.maxSoldiers > 0 ? u.soldiers / u.maxSoldiers : 0;
    return sum + (def.attack + def.defense * 0.8 + u.experience * 2.5) * ratio * 10;
  }, 0);
}

export function getFactionTotalPower(state: CampaignState, factionId: FactionId): number {
  let total = 0;
  for (const army of Object.values(state.armies)) {
    if (army.factionId === factionId) total += getArmyPower(army);
  }
  return Math.round(total);
}

export function getArmiesInTerritory(state: CampaignState, territoryId: string): ArmyState[] {
  return Object.values(state.armies).filter((a) => a.territoryId === territoryId);
}

export function getTerritoryMaxMovement(state: CampaignState, territoryId: string): number {
  const territory = state.territories[territoryId];
  if (!territory) return 1;
  return territory.buildings.includes('estradas') ? 2 : 1;
}

export function canRecruitUnit(
  state: CampaignState,
  territoryId: string,
  unitTypeId: UnitTypeId,
): { ok: boolean; reason?: string } {
  const territory = state.territories[territoryId];
  const uDef = UNIT_BY_ID[unitTypeId];
  if (!territory || !uDef) return { ok: false, reason: 'Unidade inválida.' };
  if (!uDef.factions.includes(territory.ownerId)) {
    return { ok: false, reason: 'Unidade indisponível para esta facção.' };
  }
  if (territory.recruitQueue.length >= 3) {
    return { ok: false, reason: 'Fila de recrutamento cheia (máx. 3).' };
  }
  const faction = state.factions[territory.ownerId];
  if (faction.treasury < uDef.recruitCost) {
    return { ok: false, reason: 'Denários insuficientes.' };
  }
  return { ok: true };
}

export function recruitUnitInTerritory(
  state: CampaignState,
  territoryId: string,
  unitTypeId: UnitTypeId,
): { state: CampaignState; ok: boolean; message: string } {
  const check = canRecruitUnit(state, territoryId, unitTypeId);
  if (!check.ok) {
    return { state, ok: false, message: check.reason ?? 'Recrutamento indisponível.' };
  }

  const territory = state.territories[territoryId];
  const uDef = UNIT_BY_ID[unitTypeId];
  const faction = state.factions[territory.ownerId];

  return {
    ok: true,
    message: `${uDef.name} recrutado e em treinamento em ${TERRITORY_BY_ID[territoryId]?.name ?? territoryId}.`,
    state: {
      ...state,
      factions: {
        ...state.factions,
        [faction.id]: {
          ...faction,
          treasury: faction.treasury - uDef.recruitCost,
        },
      },
      territories: {
        ...state.territories,
        [territoryId]: {
          ...territory,
          recruitQueue: [
            ...territory.recruitQueue,
            { unitTypeId, turnsRemaining: uDef.recruitTurns },
          ],
        },
      },
    },
  };
}

export function addUnitToTerritoryArmy(
  state: CampaignState,
  territoryId: string,
  factionId: FactionId,
  unitTypeId: UnitTypeId,
): CampaignState {
  const territory = state.territories[territoryId];
  const xpBonus = territory?.buildings.some((b) => BUILDING_BY_ID[b].effects.startingXpBonus) ? 1 : 0;
  const newUnit = makeUnit(unitTypeId, `rec_${factionId}`, xpBonus);
  const existing = Object.values(state.armies).find(
    (a) => a.territoryId === territoryId && a.factionId === factionId,
  );

  if (existing) {
    return {
      ...state,
      armies: {
        ...state.armies,
        [existing.id]: {
          ...existing,
          units: [...existing.units, newUnit],
        },
      },
    };
  }

  const newArmyId = `army_${factionId}_${territoryId}_${Date.now()}_${Math.floor(Math.random() * 1000)}`;
  const maxMove = getTerritoryMaxMovement(state, territoryId);
  const generalNames: Record<FactionId, string> = {
    rome: 'Quinto Fábio Máximo',
    carthage: 'Giscão',
    gaul: 'Comio',
    macedon: 'Demétrio de Faros',
    egypt: 'Sosíbio',
    seleucid: 'Molão',
  };

  return {
    ...state,
    armies: {
      ...state.armies,
      [newArmyId]: {
        id: newArmyId,
        name: factionId === 'rome' ? `Legião de ${TERRITORY_BY_ID[territoryId]?.name ?? territoryId}` : `Força de ${TERRITORY_BY_ID[territoryId]?.name ?? territoryId}`,
        factionId,
        territoryId,
        general: {
          name: generalNames[factionId] ?? 'Legado Provincial',
          commandSkill: 2,
          loyalty: 82,
          portrait: FACTION_BY_ID[factionId].ruler.portrait,
        },
        posture: 'equilibrada',
        movementPoints: maxMove,
        maxMovementPoints: maxMove,
        units: [newUnit],
      },
    },
  };
}

export function setArmyPosture(
  state: CampaignState,
  armyId: string,
  posture: ArmyPosture,
): CampaignState {
  const army = state.armies[armyId];
  if (!army) return state;
  return {
    ...state,
    armies: {
      ...state.armies,
      [armyId]: { ...army, posture },
    },
  };
}

export function renameArmyGeneral(
  state: CampaignState,
  armyId: string,
  generalName: string,
): CampaignState {
  const army = state.armies[armyId];
  const trimmed = generalName.trim();
  if (!army || !trimmed) return state;
  return {
    ...state,
    armies: {
      ...state.armies,
      [armyId]: {
        ...army,
        general: {
          ...army.general,
          name: trimmed,
        },
      },
    },
  };
}

export function splitArmy(
  state: CampaignState,
  armyId: string,
): { state: CampaignState; ok: boolean; newArmyId?: string } {
  const army = state.armies[armyId];
  if (!army || army.units.length < 2) return { state, ok: false };
  const half = Math.ceil(army.units.length / 2);
  const keepUnits = army.units.slice(0, half);
  const splitUnits = army.units.slice(half);
  const newArmyId = `${army.id}_det_${state.turn}_${Object.keys(state.armies).length}`;

  return {
    ok: true,
    newArmyId,
    state: {
      ...state,
      armies: {
        ...state.armies,
        [armyId]: { ...army, units: keepUnits },
        [newArmyId]: {
          ...army,
          id: newArmyId,
          name: `${army.name} (Destacamento)`,
          general: {
            ...army.general,
            name: 'Centurião Legado',
            commandSkill: Math.max(1, army.general.commandSkill - 1),
          },
          units: splitUnits,
        },
      },
    },
  };
}

export function mergeArmiesInTerritory(
  state: CampaignState,
  primaryArmyId: string,
  secondaryArmyId: string,
): { state: CampaignState; ok: boolean } {
  const a = state.armies[primaryArmyId];
  const b = state.armies[secondaryArmyId];
  if (!a || !b || a.id === b.id || a.factionId !== b.factionId || a.territoryId !== b.territoryId) {
    return { state, ok: false };
  }
  const nextArmies = { ...state.armies };
  nextArmies[primaryArmyId] = {
    ...a,
    units: [...a.units, ...b.units],
    movementPoints: Math.min(a.movementPoints, b.movementPoints),
  };
  delete nextArmies[secondaryArmyId];
  return { ok: true, state: { ...state, armies: nextArmies } };
}

function chooseWeather(seed: number, season: string): WeatherType {
  const step = nextRandom(seed);
  if (season === 'inverno') {
    return step.value < 0.45 ? 'neblina' : step.value < 0.8 ? 'chuva' : 'ensolarado';
  }
  if (season === 'outono') {
    return step.value < 0.38 ? 'chuva' : step.value < 0.6 ? 'neblina' : 'ensolarado';
  }
  return step.value < 0.18 ? 'chuva' : step.value < 0.28 ? 'neblina' : 'ensolarado';
}

export interface MoveArmyResult {
  state: CampaignState;
  ok: boolean;
  battleTriggered: boolean;
  message: string;
}

export function moveArmyToTerritory(
  state: CampaignState,
  armyId: string,
  targetTerritoryId: string,
  autoDeclareWar = false,
): MoveArmyResult {
  const army = state.armies[armyId];
  if (!army) return { state, ok: false, battleTriggered: false, message: 'Exército não encontrado.' };
  if (army.movementPoints <= 0) {
    return { state, ok: false, battleTriggered: false, message: 'Sem pontos de movimento neste turno.' };
  }

  const originDef = TERRITORY_BY_ID[army.territoryId];
  const target = state.territories[targetTerritoryId];
  if (!originDef || !target || !originDef.neighbors.includes(targetTerritoryId)) {
    return { state, ok: false, battleTriggered: false, message: 'Destino fora de alcance.' };
  }

  const fromId = army.territoryId;

  // Movimento amigável
  if (target.ownerId === army.factionId) {
    const nextState: CampaignState = {
      ...state,
      armies: {
        ...state.armies,
        [armyId]: {
          ...army,
          territoryId: targetTerritoryId,
          movementPoints: army.movementPoints - 1,
        },
      },
      armyMoveLog: [
        ...state.armyMoveLog.slice(-12),
        { armyId, from: fromId, to: targetTerritoryId, timestamp: Date.now() },
      ],
    };
    return {
      state: nextState,
      ok: true,
      battleTriggered: false,
      message: `${army.name} marchou para ${TERRITORY_BY_ID[targetTerritoryId]?.name ?? targetTerritoryId}.`,
    };
  }

  // Checar diplomacia
  let working = state;
  const attackerFaction = working.factions[army.factionId];
  const defenderFactionId = target.ownerId;
  const rel = attackerFaction.relations[defenderFactionId];

  if (rel?.status !== 'guerra') {
    if (rel?.status === 'alianca' || rel?.militaryAccess) {
      return {
        state: {
          ...working,
          armies: {
            ...working.armies,
            [armyId]: { ...army, territoryId: targetTerritoryId, movementPoints: army.movementPoints - 1 },
          },
        },
        ok: true,
        battleTriggered: false,
        message: `${army.name} atravessou ${TERRITORY_BY_ID[targetTerritoryId]?.name ?? targetTerritoryId} com salvo-conduto.`,
      };
    }
    if (!autoDeclareWar) {
      return {
        state,
        ok: false,
        battleTriggered: false,
        message: 'É necessário declarar guerra antes de invadir esta província.',
      };
    }
    // Declaração automática de guerra
    const defenderFaction = working.factions[defenderFactionId];
    working = {
      ...working,
      factions: {
        ...working.factions,
        [army.factionId]: {
          ...attackerFaction,
          relations: {
            ...attackerFaction.relations,
            [defenderFactionId]: {
              ...rel,
              status: 'guerra',
              score: -85,
              tradeAgreement: false,
              militaryAccess: false,
              lastResponse: 'A guerra foi declarada por invasão direta!',
            },
          },
        },
        [defenderFactionId]: {
          ...defenderFaction,
          relations: {
            ...defenderFaction.relations,
            [army.factionId]: {
              ...defenderFaction.relations[army.factionId],
              status: 'guerra',
              score: -85,
              tradeAgreement: false,
              militaryAccess: false,
              lastResponse: 'Invasão covarde! Responderemos com aço!',
            },
          },
        },
      },
      politics:
        army.factionId === 'rome'
          ? {
              ...working.politics,
              reputacaoDiplomatica: Math.max(0, working.politics.reputacaoDiplomatica - 8),
            }
          : working.politics,
    };
  }

  // Verificar todos os exércitos defensores na província
  const defenderArmies = Object.values(working.armies).filter(
    (a) => a.territoryId === targetTerritoryId && a.factionId === defenderFactionId,
  );
  const defenderArmy = defenderArmies[0] ?? null;

  // Gastar ponto de movimento
  const updatedArmy: ArmyState = {
    ...army,
    movementPoints: army.movementPoints - 1,
  };

  const involvesPlayer = army.factionId === 'rome' || defenderFactionId === 'rome';
  const targetName = TERRITORY_BY_ID[targetTerritoryId]?.name ?? targetTerritoryId;

  // Combates IA vs IA são resolvidos automaticamente sem abrir o campo tático do jogador
  if (!involvesPlayer) {
    const atkPower = Math.max(1, getArmyPower(updatedArmy));
    const defArmiesPower = defenderArmies.reduce((sum, a) => sum + getArmyPower(a), 0);
    const defPower = Math.max(1, defArmiesPower + target.garrisonPower * 2.2);
    const atkWins = atkPower >= defPower * 0.96;

    const atkLossRatio = Math.min(0.68, (defPower / atkPower) * 0.34);
    const defLossRatio = atkWins ? Math.min(0.75, (atkPower / defPower) * 0.42) : Math.min(0.45, (atkPower / defPower) * 0.25);

    const nextArmies = { ...working.armies };
    const nextTerritories = { ...working.territories };

    const survivingAtkUnits = updatedArmy.units
      .map((u) => ({ ...u, soldiers: Math.max(1, Math.round(u.soldiers * (1 - atkLossRatio))) }))
      .filter((u) => u.soldiers > 0);

    if (atkWins && survivingAtkUnits.length > 0) {
      nextArmies[armyId] = {
        ...updatedArmy,
        territoryId: targetTerritoryId,
        units: survivingAtkUnits,
      };
      // Recuar ou remover exércitos defensores
      const targetDef = TERRITORY_BY_ID[targetTerritoryId];
      const retreatOptions = (targetDef?.neighbors ?? []).filter(
        (nId) => nextTerritories[nId]?.ownerId === defenderFactionId,
      );
      for (const dArmy of defenderArmies) {
        const survivingDef = dArmy.units
          .map((u) => ({ ...u, soldiers: Math.round(u.soldiers * (1 - defLossRatio)) }))
          .filter((u) => u.soldiers >= 12);
        if (retreatOptions.length > 0 && survivingDef.length > 0) {
          nextArmies[dArmy.id] = {
            ...dArmy,
            territoryId: retreatOptions[0],
            units: survivingDef,
          };
        } else {
          delete nextArmies[dArmy.id];
        }
      }
      nextTerritories[targetTerritoryId] = {
        ...target,
        ownerId: army.factionId,
        loyalty: Math.max(38, Math.round(target.loyalty * 0.65)),
        garrisonPower: Math.max(55, Math.round(target.garrisonPower * 0.5)),
        turnsSinceConquest: 0,
      };
      return {
        ok: true,
        battleTriggered: false,
        message: `${FACTION_BY_ID[army.factionId].shortName} derrotou ${FACTION_BY_ID[defenderFactionId].shortName} e conquistou ${targetName}!`,
        state: {
          ...working,
          armies: nextArmies,
          territories: nextTerritories,
          armyMoveLog: [
            ...working.armyMoveLog.slice(-12),
            { armyId, from: fromId, to: targetTerritoryId, timestamp: Date.now() },
          ],
        },
      };
    }

    // Defensores repeliram o ataque IA
    const remainingAtkUnits = updatedArmy.units
      .map((u) => ({ ...u, soldiers: Math.round(u.soldiers * (1 - Math.min(0.8, atkLossRatio * 1.3))) }))
      .filter((u) => u.soldiers >= 12);
    if (remainingAtkUnits.length > 0) {
      nextArmies[armyId] = { ...updatedArmy, units: remainingAtkUnits };
    } else {
      delete nextArmies[armyId];
    }
    for (const dArmy of defenderArmies) {
      const survivingDef = dArmy.units
        .map((u) => ({ ...u, soldiers: Math.max(10, Math.round(u.soldiers * (1 - defLossRatio))) }));
      nextArmies[dArmy.id] = { ...dArmy, units: survivingDef };
    }
    return {
      ok: true,
      battleTriggered: false,
      message: `${FACTION_BY_ID[defenderFactionId].shortName} repeliu o avanço de ${FACTION_BY_ID[army.factionId].shortName} em ${targetName}.`,
      state: {
        ...working,
        armies: nextArmies,
      },
    };
  }

  const battleSeed = working.seed + working.turn * 97 + army.units.length * 13;
  const weather = chooseWeather(battleSeed, working.season);

  const nextState: CampaignState = {
    ...working,
    armies: {
      ...working.armies,
      [armyId]: updatedArmy,
    },
    pendingBattle: {
      id: `bat_${working.turn}_${armyId}_${targetTerritoryId}`,
      territoryId: targetTerritoryId,
      attackerFactionId: army.factionId,
      defenderFactionId,
      attackerArmyId: armyId,
      defenderArmyId: defenderArmy?.id ?? null,
      defenderArmyIds: defenderArmies.map((a) => a.id),
      isPlayerAttacker: army.factionId === 'rome',
      weather,
      seed: battleSeed,
    },
    armyMoveLog: [
      ...working.armyMoveLog.slice(-12),
      { armyId, from: fromId, to: targetTerritoryId, timestamp: Date.now() },
    ],
  };

  return {
    state: nextState,
    ok: true,
    battleTriggered: true,
    message: `Batalha iminente em ${targetName}!`,
  };
}
