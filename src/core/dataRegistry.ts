import territoriesRaw from '@/data/territories.json';
import factionsRaw from '@/data/factions.json';
import unitsRaw from '@/data/units.json';
import buildingsRaw from '@/data/buildings.json';
import formationsRaw from '@/data/formations.json';
import balanceRaw from '@/data/balance.json';
import eventsRaw from '@/data/events.json';
import historicalBattlesRaw from '@/data/historicalBattles.json';
import type {
  BackdropLandDef,
  BuildingDefinition,
  BuildingId,
  DifficultyId,
  FactionDefinition,
  FactionId,
  FormationDefinition,
  FormationId,
  GameEventDefinition,
  HistoricalBattleDefinition,
  MapLabelDef,
  RiverDef,
  SenateMissionDefinition,
  TaxLevel,
  TerritoryDefinition,
  UnitDefinition,
  UnitTypeId,
  Vec2,
} from './types';

export interface TradeRouteDef {
  from: string;
  to: string;
  type: 'land' | 'sea';
  points?: Vec2[];
}

export const WORLD_WIDTH = territoriesRaw.worldWidth;
export const WORLD_HEIGHT = territoriesRaw.worldHeight;
export const PLANNED_EXPANSION_REGIONS: string[] = territoriesRaw.plannedExpansionRegions;
export const TERRITORY_DEFS = territoriesRaw.territories as TerritoryDefinition[];
export const TERRITORY_BY_ID: Record<string, TerritoryDefinition> = Object.fromEntries(
  TERRITORY_DEFS.map((t) => [t.id, t]),
);
export const BACKDROP_LAND = (territoriesRaw.backdropLand ?? []) as BackdropLandDef[];
export const RIVERS_DATA = territoriesRaw.rivers as RiverDef[];
export const DECORATIVE_ISLANDS = territoriesRaw.decorativeIslands as Vec2[][];
export const TRADE_ROUTES = territoriesRaw.tradeRoutes as TradeRouteDef[];
export const MAP_LABELS = (territoriesRaw.mapLabels ?? []) as MapLabelDef[];
export const SEA_WAVE_POINTS = (territoriesRaw.seaWavePoints ?? []) as Vec2[];

export const FACTION_DEFS = factionsRaw.factions as FactionDefinition[];
export const FACTION_BY_ID: Record<FactionId, FactionDefinition> = Object.fromEntries(
  FACTION_DEFS.map((f) => [f.id, f]),
) as Record<FactionId, FactionDefinition>;
export const ALL_FACTION_IDS: FactionId[] = FACTION_DEFS.map((f) => f.id);
export const RIVAL_FACTION_IDS: FactionId[] = FACTION_DEFS.filter((f) => !f.isPlayer).map((f) => f.id);

export const UNIT_DEFS = unitsRaw.units as UnitDefinition[];
export const UNIT_BY_ID: Record<UnitTypeId, UnitDefinition> = Object.fromEntries(
  UNIT_DEFS.map((u) => [u.id, u]),
) as Record<UnitTypeId, UnitDefinition>;

export const BUILDING_DEFS = buildingsRaw.buildings as BuildingDefinition[];
export const BUILDING_BY_ID: Record<BuildingId, BuildingDefinition> = Object.fromEntries(
  BUILDING_DEFS.map((b) => [b.id, b]),
) as Record<BuildingId, BuildingDefinition>;

export const FORMATION_DEFS = formationsRaw.formations as FormationDefinition[];
export const FORMATION_BY_ID: Record<FormationId, FormationDefinition> = Object.fromEntries(
  FORMATION_DEFS.map((f) => [f.id, f]),
) as Record<FormationId, FormationDefinition>;

export const BALANCE = balanceRaw;
export const DIFFICULTY_BY_ID = balanceRaw.difficulties as Record<
  DifficultyId,
  {
    label: string;
    description: string;
    startingTreasury: number;
    startingFood: number;
    aiIncomeMod: number;
    aiCombatMod: number;
    playerCombatMod: number;
    aiAggression: number;
  }
>;
export const TAX_POLICY_BY_ID = balanceRaw.taxPolicies as Record<
  TaxLevel,
  {
    label: string;
    multiplier: number;
    happinessDelta: number;
    revoltRiskDelta: number;
  }
>;
export const RANKS = balanceRaw.ranks;

export const EVENT_DEFS = eventsRaw.events as GameEventDefinition[];
export const SENATE_MISSION_DEFS = eventsRaw.senateMissions as SenateMissionDefinition[];

export const HISTORICAL_BATTLE_DEFS = (
  historicalBattlesRaw.battles as HistoricalBattleDefinition[]
)
  .slice()
  .sort((a, b) => a.order - b.order);

export const HISTORICAL_BATTLE_BY_ID: Record<string, HistoricalBattleDefinition> = Object.fromEntries(
  HISTORICAL_BATTLE_DEFS.map((b) => [b.id, b]),
);
