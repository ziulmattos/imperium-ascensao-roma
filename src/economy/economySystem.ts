import {
  BALANCE,
  BUILDING_BY_ID,
  DIFFICULTY_BY_ID,
  RANKS,
  TAX_POLICY_BY_ID,
  TERRITORY_BY_ID,
  UNIT_BY_ID,
} from '@/core/dataRegistry';
import { clamp } from '@/core/rng';
import type {
  BuildingId,
  CampaignState,
  EconomyBreakdown,
  FactionId,
  TaxLevel,
  TerritoryState,
} from '@/core/types';

export function getTerritoryEconomy(
  state: CampaignState,
  territory: TerritoryState,
): {
  taxIncome: number;
  tradeIncome: number;
  foodProduction: number;
  buildingUpkeep: number;
  occupationCost: number;
} {
  const taxMod = TAX_POLICY_BY_ID[territory.taxLevel].multiplier;
  const rank = RANKS.find((r) => r.id === state.politics.rankId) ?? RANKS[0];
  const rankBonus = territory.ownerId === 'rome' ? 1 + rank.incomeBonus : 1;

  let taxFlatBonus = 0;
  let tradeBonus = 0;
  let foodBonus = 0;
  let buildingUpkeep = 0;

  for (const bId of territory.buildings) {
    const bDef = BUILDING_BY_ID[bId];
    taxFlatBonus += bDef.effects.taxBonus ?? 0;
    tradeBonus += bDef.effects.tradeBonus ?? 0;
    foodBonus += bDef.effects.foodBonus ?? 0;
    buildingUpkeep += bDef.upkeep;
  }

  const baseTax = territory.wealth * 0.48 + territory.population * 0.025 + taxFlatBonus;
  const taxIncome = Math.round(baseTax * taxMod * rankBonus);

  const def = TERRITORY_BY_ID[territory.id];
  const faction = state.factions[territory.ownerId];
  let activeTradePartners = 0;
  if (def) {
    for (const nId of def.neighbors) {
      const neighbor = state.territories[nId];
      if (!neighbor) continue;
      if (neighbor.ownerId === territory.ownerId) {
        activeTradePartners += 0.5;
      } else if (faction.relations[neighbor.ownerId]?.tradeAgreement) {
        activeTradePartners += 1;
      }
    }
  }

  const tradeIncome = Math.round((tradeBonus + activeTradePartners * 32) * rankBonus);
  const foodProduction = Math.round(territory.agriculture + foodBonus);
  const occupationCost =
    territory.turnsSinceConquest < 3 && territory.loyalty < 75
      ? BALANCE.economy.occupationCostLowLoyalty
      : 0;

  return { taxIncome, tradeIncome, foodProduction, buildingUpkeep, occupationCost };
}

export function calculateFactionEconomy(
  state: CampaignState,
  factionId: FactionId,
): EconomyBreakdown {
  const faction = state.factions[factionId];
  const diff = DIFFICULTY_BY_ID[state.difficulty];
  const aiIncomeMult = factionId === 'rome' ? 1 : diff.aiIncomeMod;

  let taxIncome = 0;
  let tradeIncome = 0;
  let foodProduction = 0;
  let infraExpense = 0;
  let occupationExpense = 0;
  let totalPop = 0;
  let territoryCount = 0;

  for (const territory of Object.values(state.territories)) {
    if (territory.ownerId !== factionId) continue;
    territoryCount += 1;
    totalPop += territory.population;
    const tEco = getTerritoryEconomy(state, territory);
    taxIncome += tEco.taxIncome;
    tradeIncome += tEco.tradeIncome;
    foodProduction += tEco.foodProduction;
    infraExpense += tEco.buildingUpkeep;
    occupationExpense += tEco.occupationCost;
  }

  let militaryExpense = 0;
  let totalUnits = 0;
  for (const army of Object.values(state.armies)) {
    if (army.factionId !== factionId) continue;
    for (const u of army.units) {
      militaryExpense += UNIT_BY_ID[u.typeId].upkeep;
      totalUnits += 1;
    }
  }

  let tributeIncome = 0;
  let tributeExpense = 0;
  for (const rel of Object.values(faction.relations)) {
    tributeIncome += rel.tributeFromTarget;
    tributeExpense += rel.tributeToTarget;
  }

  const adminExpense = territoryCount * BALANCE.economy.adminCostPerTerritory;
  taxIncome = Math.round(taxIncome * aiIncomeMult);
  tradeIncome = Math.round(tradeIncome * aiIncomeMult);

  const foodConsumption = Math.round(
    (totalPop / 1000) * BALANCE.economy.foodPer1000Pop + totalUnits * BALANCE.economy.foodPerUnit,
  );
  const foodBalance = foodProduction - foodConsumption;

  const netBalance =
    taxIncome +
    tradeIncome +
    tributeIncome -
    militaryExpense -
    adminExpense -
    infraExpense -
    occupationExpense -
    tributeExpense;

  return {
    taxIncome,
    tradeIncome,
    tributeIncome,
    militaryExpense,
    adminExpense,
    infraExpense,
    occupationExpense,
    tributeExpense,
    netBalance,
    foodProduction,
    foodConsumption,
    foodBalance,
  };
}

export function setTerritoryTaxLevel(
  state: CampaignState,
  territoryId: string,
  taxLevel: TaxLevel,
): CampaignState {
  const territory = state.territories[territoryId];
  if (!territory) return state;
  return {
    ...state,
    territories: {
      ...state.territories,
      [territoryId]: {
        ...territory,
        taxLevel,
      },
    },
  };
}

export function canBuildInTerritory(
  state: CampaignState,
  territoryId: string,
  buildingId: BuildingId,
): { ok: boolean; reason?: string } {
  const territory = state.territories[territoryId];
  const def = TERRITORY_BY_ID[territoryId];
  const bDef = BUILDING_BY_ID[buildingId];
  if (!territory || !def || !bDef) return { ok: false, reason: 'Território inválido.' };
  if (territory.buildings.includes(buildingId)) return { ok: false, reason: 'Já construída.' };
  if (territory.buildingQueue) return { ok: false, reason: 'Já existe uma obra em andamento.' };
  if (bDef.requiresCoastal && !def.isCoastal) return { ok: false, reason: 'Requer província costeira.' };
  const faction = state.factions[territory.ownerId];
  if (faction.treasury < bDef.cost) return { ok: false, reason: 'Tesouro insuficiente.' };
  return { ok: true };
}

export function startBuildingConstruction(
  state: CampaignState,
  territoryId: string,
  buildingId: BuildingId,
): { state: CampaignState; ok: boolean; message: string } {
  const check = canBuildInTerritory(state, territoryId, buildingId);
  if (!check.ok) {
    return { state, ok: false, message: check.reason ?? 'Não foi possível iniciar a obra.' };
  }

  const territory = state.territories[territoryId];
  const bDef = BUILDING_BY_ID[buildingId];
  const owner = state.factions[territory.ownerId];

  return {
    ok: true,
    message: `Construção iniciada: ${bDef.name}.`,
    state: {
      ...state,
      factions: {
        ...state.factions,
        [owner.id]: {
          ...owner,
          treasury: owner.treasury - bDef.cost,
        },
      },
      territories: {
        ...state.territories,
        [territoryId]: {
          ...territory,
          buildingQueue: {
            buildingId,
            turnsRemaining: bDef.buildTurns,
            totalTurns: bDef.buildTurns,
          },
        },
      },
    },
  };
}

export function recomputeTerritoryMetrics(territory: TerritoryState): TerritoryState {
  const taxPolicy = TAX_POLICY_BY_ID[territory.taxLevel];
  let happyBonus = 0;
  let loyaltyBonus = 0;
  let revoltReduction = 0;

  for (const bId of territory.buildings) {
    const eff = BUILDING_BY_ID[bId].effects;
    happyBonus += eff.happinessBonus ?? 0;
    loyaltyBonus += eff.loyaltyBonus ?? 0;
    revoltReduction += eff.revoltRiskReduction ?? 0;
  }

  const happiness = clamp(territory.happiness + Math.round(taxPolicy.happinessDelta * 0.55) + Math.round(happyBonus * 0.12), 5, 100);
  const loyaltyTarget = clamp(50 + happiness * 0.45 + loyaltyBonus * 0.6 - (territory.turnsSinceConquest < 3 ? 16 : 0), 10, 100);
  const loyalty = clamp(Math.round(territory.loyalty * 0.72 + loyaltyTarget * 0.28), 5, 100);

  const baseRevolt = 100 - happiness * 0.65 - loyalty * 0.45 + taxPolicy.revoltRiskDelta - revoltReduction;
  const revoltRisk = clamp(Math.round(baseRevolt), 0, 100);

  return {
    ...territory,
    happiness,
    loyalty,
    revoltRisk,
  };
}
