import {
  BUILDING_DEFS,
  DIFFICULTY_BY_ID,
  FACTION_BY_ID,
  TERRITORY_BY_ID,
  UNIT_BY_ID,
  UNIT_DEFS,
} from '@/core/dataRegistry';
import { canBuildInTerritory, startBuildingConstruction } from '@/economy/economySystem';
import {
  getArmyPower,
  moveArmyToTerritory,
  recruitUnitInTerritory,
} from '@/military/militarySystem';
import { nextRandom } from '@/core/rng';
import type { BuildingId, CampaignState, FactionId } from '@/core/types';

export interface AITurnOutcome {
  state: CampaignState;
  actions: string[];
  rngState: number;
}

export function runStrategicAIForFaction(
  initialState: CampaignState,
  factionId: FactionId,
  initialRngState: number,
): AITurnOutcome {
  let state = initialState;
  let rngState = initialRngState;
  const actions: string[] = [];
  const factionDef = FACTION_BY_ID[factionId];
  const diff = DIFFICULTY_BY_ID[state.difficulty];
  const isExpansionist = factionDef.aiProfile === 'expansionist';

  const ownedTerritories = Object.values(state.territories).filter((t) => t.ownerId === factionId);
  if (ownedTerritories.length === 0) return { state, actions, rngState };

  // 1. Construção econômica ou militar (máx. 1 obra iniciada por facção/turno para equilibrar relatórios)
  const buildPriority: BuildingId[] = isExpansionist
    ? ['quarteis', 'fazendas', 'muralhas', 'estradas', 'mercados']
    : ['mercados', 'portos', 'fazendas', 'quarteis', 'aquedutos'];

  let buildsStarted = 0;
  for (const territory of ownedTerritories) {
    if (buildsStarted >= 1 || territory.buildingQueue || state.factions[factionId].treasury < 350) continue;
    for (const bId of buildPriority) {
      if (canBuildInTerritory(state, territory.id, bId).ok) {
        const res = startBuildingConstruction(state, territory.id, bId);
        if (res.ok) {
          state = res.state;
          buildsStarted += 1;
          const bName = BUILDING_DEFS.find((b) => b.id === bId)?.name ?? bId;
          actions.push(`${factionDef.shortName} iniciou obras de ${bName} em ${TERRITORY_BY_ID[territory.id]?.name ?? territory.id}.`);
          break;
        }
      }
    }
  }

  // 2. Recrutamento de tropas dinâmico conforme unidades da facção (máx. 1 por facção/turno)
  const unitPool = UNIT_DEFS.filter(
    (u) => u.factions.includes(factionId) && u.id !== 'maquinas_cerco',
  ).map((u) => u.id);

  let recruitsStarted = 0;
  for (const territory of ownedTerritories) {
    if (recruitsStarted >= 1 || unitPool.length === 0) break;
    const tArmies = Object.values(state.armies).filter(
      (a) => a.factionId === factionId && a.territoryId === territory.id,
    );
    const totalUnits = tArmies.reduce((sum, a) => sum + a.units.length, 0);
    if (totalUnits >= 5 || territory.recruitQueue.length >= 1) continue;

    const r = nextRandom(rngState);
    rngState = r.nextState;
    const pick = unitPool[Math.floor(r.value * unitPool.length)];
    const uDef = UNIT_BY_ID[pick];
    if (state.factions[factionId].treasury >= uDef.recruitCost + 120) {
      const rec = recruitUnitInTerritory(state, territory.id, pick);
      if (rec.ok) {
        state = rec.state;
        recruitsStarted += 1;
        actions.push(`${factionDef.shortName} recrutou ${uDef.name} em ${TERRITORY_BY_ID[territory.id]?.name ?? territory.id}.`);
      }
    }
  }

  // 3. Movimentação e decisões ofensivas/defensivas
  const myArmies = Object.values(state.armies).filter(
    (a) => a.factionId === factionId && a.movementPoints > 0 && a.units.length > 0,
  );

  const baseThreshold =
    factionDef.aiProfile === 'expansionist'
      ? 1.05
      : factionDef.aiProfile === 'opportunistic'
        ? 1.15
        : factionDef.aiProfile === 'defensive'
          ? 1.4
          : 1.25;

  for (const army of myArmies) {
    if (state.pendingBattle) break;
    const def = TERRITORY_BY_ID[army.territoryId];
    if (!def) continue;

    const myPower = getArmyPower(army);
    const threshold = baseThreshold / diff.aiAggression;

    // Avaliar vizinhos inimigos em guerra
    const warTargets = def.neighbors
      .map((nId) => state.territories[nId])
      .filter((t) => t && t.ownerId !== factionId && state.factions[factionId].relations[t.ownerId]?.status === 'guerra');

    let bestTarget: string | null = null;
    let bestScore = -999;

    for (const target of warTargets) {
      const enemyArmies = Object.values(state.armies).filter(
        (a) => a.territoryId === target.id && a.factionId === target.ownerId,
      );
      const enemyPower =
        enemyArmies.reduce((s, a) => s + getArmyPower(a), 0) + target.garrisonPower * 2.2;
      const ratio = enemyPower > 0 ? myPower / enemyPower : 3;

      if (ratio >= threshold && state.turn >= 2) {
        const score = ratio * 100 + (target.id === 'roma' ? 35 : 0);
        if (score > bestScore) {
          bestScore = score;
          bestTarget = target.id;
        }
      }
    }

    if (bestTarget) {
      const r = nextRandom(rngState);
      rngState = r.nextState;
      if (r.value < 0.45 * diff.aiAggression) {
        const moveRes = moveArmyToTerritory(state, army.id, bestTarget, false);
        if (moveRes.ok) {
          state = moveRes.state;
          const targetName = TERRITORY_BY_ID[bestTarget]?.name ?? bestTarget;
          actions.push(`${factionDef.shortName} marchou com ${army.name} contra ${targetName}!`);
          break;
        }
      }
    } else if (myPower > 400) {
      // Reforçar fronteira amiga se possível
      const borderFriends = def.neighbors.filter((nId) => {
        const t = state.territories[nId];
        if (!t || t.ownerId !== factionId) return false;
        const nDef = TERRITORY_BY_ID[nId];
        return nDef?.neighbors.some((nn) => state.territories[nn]?.ownerId !== factionId);
      });
      const currentIsBorder = def.neighbors.some((nn) => state.territories[nn]?.ownerId !== factionId);
      if (!currentIsBorder && borderFriends.length > 0) {
        const dest = borderFriends[0];
        const moveRes = moveArmyToTerritory(state, army.id, dest, false);
        if (moveRes.ok) {
          state = moveRes.state;
          actions.push(`${factionDef.shortName} reposicionou ${army.name} para a fronteira em ${TERRITORY_BY_ID[dest]?.name ?? dest}.`);
        }
      }
    }
  }

  return { state, actions, rngState };
}
