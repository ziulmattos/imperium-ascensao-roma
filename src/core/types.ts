export type FactionId = 'rome' | 'carthage' | 'gaul' | 'macedon' | 'egypt' | 'seleucid';
export type DifficultyId = 'recruta' | 'legado' | 'consul';
export type SeasonId = 'primavera' | 'verao' | 'outono' | 'inverno';
export type TaxLevel = 'baixa' | 'normal' | 'alta' | 'extorsiva';
export type TerrainType = 'planicie' | 'colina' | 'floresta';
export type CultureType =
  | 'romana'
  | 'gaulesa'
  | 'germanica'
  | 'cartaginesa'
  | 'iberica'
  | 'britanica'
  | 'dacia'
  | 'grega'
  | 'macedonia'
  | 'egipcia'
  | 'oriental';
export type AIProfile = 'expansionist' | 'defensive' | 'commercial' | 'diplomatic' | 'opportunistic';
export type ArmyPosture = 'ofensiva' | 'equilibrada' | 'defensiva';
export type DiplomaticStatus = 'guerra' | 'paz' | 'alianca';
export type WeatherType = 'ensolarado' | 'chuva' | 'neblina';
export type BattlePhase = 'deployment' | 'active' | 'finished';

export type BuildingId =
  | 'estradas'
  | 'aquedutos'
  | 'mercados'
  | 'portos'
  | 'quarteis'
  | 'muralhas'
  | 'fazendas'
  | 'templos'
  | 'anfiteatros';

export type UnitTypeId =
  | 'legionarios'
  | 'infantaria_pesada'
  | 'infantaria_leve'
  | 'arqueiros'
  | 'cavalaria'
  | 'lanceiros'
  | 'auxiliares'
  | 'elefantes_guerra'
  | 'maquinas_cerco'
  | 'guarda_pretoriana'
  | 'batalhao_sagrado'
  | 'guerreiros_jurados'
  | 'companheiros_reais'
  | 'carros_guerra'
  | 'catafractarios';

export type BattleAbilityId =
  | 'salva_pilos'
  | 'grito_guerra'
  | 'muralha_ferro'
  | 'flechas_incendiarias'
  | 'investida_trovao'
  | 'tocar_cornu';

export interface ActiveUnitAbility {
  id: BattleAbilityId;
  remaining: number;
}

export type FormationId =
  | 'linha'
  | 'coluna'
  | 'cunha'
  | 'defensiva'
  | 'testudo'
  | 'falange'
  | 'orbis'
  | 'escaramuca'
  | 'flancos_reforcados'
  | 'reserva_estrategica';

export type DeploymentPresetId =
  | 'acies'
  | 'triplex_acies'
  | 'falange_cerrada'
  | 'meia_lua';

export interface Vec2 {
  x: number;
  y: number;
}

export interface RiverDef {
  name: string;
  points: Vec2[];
  fertile?: boolean;
}

export interface BackdropLandDef {
  points: Vec2[];
  tone: 'north' | 'desert';
}

export interface MapLabelDef {
  text: string;
  x: number;
  y: number;
  kind: 'sea' | 'region';
  size?: number;
}

export type BattleEnvironmentThemeId =
  | 'tuscan_lakeshore'
  | 'apulia_plains'
  | 'tunisia_steppe'
  | 'nile_delta'
  | 'greek_highlands'
  | 'anatolia_valley'
  | 'macedon_foothills'
  | 'gallic_siege'
  | 'northern_forest';

export interface TerritoryDefinition {
  id: string;
  name: string;
  capitalCityName?: string;
  regionLabel: string;
  initialOwner: FactionId;
  isRome: boolean;
  isCapital: boolean;
  isCoastal: boolean;
  terrain: TerrainType;
  biome?: 'mediterranean' | 'forest' | 'arid';
  treeStyle?: 'cypress' | 'pine' | 'olive' | 'palm';
  environmentTheme?: BattleEnvironmentThemeId;
  neighbors: string[];
  seaNeighbors: string[];
  center: Vec2;
  cityPos: Vec2;
  portPos?: Vec2;
  polygon: Vec2[];
  extraPolygons?: Vec2[][];
  mountains: Array<{ x: number; y: number; scale: number }>;
  forests: Array<{ x: number; y: number }>;
  initialStats: {
    population: number;
    wealth: number;
    agriculture: number;
    recruitmentCap: number;
    happiness: number;
    loyalty: number;
    culture: CultureType;
    taxLevel: TaxLevel;
    infrastructure: number;
    garrisonPower: number;
    buildings: BuildingId[];
  };
}

export interface FactionDefinition {
  id: FactionId;
  name: string;
  shortName: string;
  isPlayer: boolean;
  color: string;
  secondaryColor: string;
  bannerColor: string;
  aiProfile: AIProfile;
  ruler: {
    name: string;
    title: string;
    portrait: string;
    personality: string;
    traits: string[];
    bio: string;
  };
}

export interface UnitDefinition {
  id: UnitTypeId;
  name: string;
  category: string;
  soldiers: number;
  visualSoldiers: number;
  attack: number;
  defense: number;
  speed: number;
  discipline: number;
  morale: number;
  range: number;
  recruitCost: number;
  upkeep: number;
  recruitTurns: number;
  factions: FactionId[];
  exclusiveFaction?: FactionId;
  abilities?: BattleAbilityId[];
  bonusVs: Partial<Record<UnitTypeId | string, number>>;
  description: string;
}

export interface BuildingDefinition {
  id: BuildingId;
  name: string;
  cost: number;
  buildTurns: number;
  upkeep: number;
  requiresCoastal: boolean;
  description: string;
  effects: {
    taxBonus?: number;
    tradeBonus?: number;
    foodBonus?: number;
    happinessBonus?: number;
    loyaltyBonus?: number;
    wealthBonus?: number;
    populationGrowthBonus?: number;
    recruitmentBonus?: number;
    garrisonBonus?: number;
    revoltRiskReduction?: number;
    movementBonus?: number;
    infrastructureBonus?: number;
    startingXpBonus?: number;
    prestigeBonus?: number;
  };
}

export interface FormationDefinition {
  id: FormationId;
  name: string;
  description: string;
  attackMod: number;
  defenseMod: number;
  missileDefenseMod: number;
  speedMod: number;
  chargeMod: number;
  moraleMod: number;
  widthSpacing: number;
  depthSpacing: number;
  columnsRatio: number;
  immuneToFlank?: boolean;
  antiCavalryMod?: number;
  flankVulnerabilityMod?: number;
}

export interface EventChoice {
  id: string;
  label: string;
  effectSummary: string;
  effects: {
    treasury?: number;
    food?: number;
    prestige?: number;
    popularity?: number;
    senateInfluence?: number;
    troopLoyalty?: number;
    diplomaticRep?: number;
    prosperity?: number;
    romeHappiness?: number;
    armyXp?: number;
    allRelations?: number;
  };
}

export interface GameEventDefinition {
  id: string;
  title: string;
  description: string;
  category: 'economia' | 'politica' | 'militar' | 'cultura' | 'diplomacia';
  choices: EventChoice[];
}

export interface SenateMissionDefinition {
  id: string;
  title: string;
  description: string;
  targetType: 'own_territory' | 'build_any' | 'territory_count' | 'treasury_min';
  targetValue: string | number;
  rewardTreasury: number;
  rewardPrestige: number;
  rewardSenate: number;
}

export interface BuildingQueueItem {
  buildingId: BuildingId;
  turnsRemaining: number;
  totalTurns: number;
}

export interface RecruitQueueItem {
  unitTypeId: UnitTypeId;
  turnsRemaining: number;
}

export interface TerritoryState {
  id: string;
  ownerId: FactionId;
  population: number;
  wealth: number;
  agriculture: number;
  recruitmentCap: number;
  happiness: number;
  loyalty: number;
  culture: CultureType;
  taxLevel: TaxLevel;
  infrastructure: number;
  garrisonPower: number;
  revoltRisk: number;
  buildings: BuildingId[];
  buildingQueue: BuildingQueueItem | null;
  recruitQueue: RecruitQueueItem[];
  turnsSinceConquest: number;
}

export interface UnitInstance {
  id: string;
  typeId: UnitTypeId;
  soldiers: number;
  maxSoldiers: number;
  experience: number;
  morale: number;
  fatigue: number;
}

export interface GeneralState {
  name: string;
  commandSkill: number;
  loyalty: number;
  portrait: string;
}

export interface ArmyState {
  id: string;
  name: string;
  factionId: FactionId;
  territoryId: string;
  general: GeneralState;
  posture: ArmyPosture;
  movementPoints: number;
  maxMovementPoints: number;
  units: UnitInstance[];
}

export interface DiplomaticRelation {
  targetFactionId: FactionId;
  status: DiplomaticStatus;
  score: number;
  tradeAgreement: boolean;
  militaryAccess: boolean;
  tributeFromTarget: number;
  tributeToTarget: number;
  vassalOf: FactionId | null;
  lastResponse: string;
}

export interface FactionState {
  id: FactionId;
  treasury: number;
  food: number;
  rulerName: string;
  relations: Record<string, DiplomaticRelation>;
}

export interface SenateMissionState {
  id: string;
  completed: boolean;
  rewarded: boolean;
}

export interface PoliticsState {
  rankId: string;
  prestigioMilitar: number;
  popularidade: number;
  influenciaSenado: number;
  lealdadeTropas: number;
  reputacaoDiplomatica: number;
  prosperidadeEconomica: number;
  buildingsCompletedTotal: number;
  missions: SenateMissionState[];
  usedActionsThisTurn: string[];
}

export interface EconomyBreakdown {
  taxIncome: number;
  tradeIncome: number;
  tributeIncome: number;
  militaryExpense: number;
  adminExpense: number;
  infraExpense: number;
  occupationExpense: number;
  tributeExpense: number;
  netBalance: number;
  foodProduction: number;
  foodConsumption: number;
  foodBalance: number;
}

export interface TurnReport {
  turn: number;
  yearBC: number;
  season: SeasonId;
  economy: EconomyBreakdown;
  populationDelta: number;
  completedBuildings: Array<{ territoryName: string; buildingName: string }>;
  completedRecruits: Array<{ territoryName: string; unitName: string }>;
  enemyActions: string[];
  eventsAndDiplomacy: string[];
  revolts: string[];
  missionsCompleted: string[];
}

export interface PendingBattleContext {
  id: string;
  territoryId: string;
  attackerFactionId: FactionId;
  defenderFactionId: FactionId;
  attackerArmyId: string;
  defenderArmyId: string | null;
  defenderArmyIds?: string[];
  isPlayerAttacker: boolean;
  weather: WeatherType;
  seed: number;
}

export interface CampaignOutcome {
  status: 'victory' | 'defeat';
  reason: 'territories_held' | 'total_supremacy' | 'rome_lost';
  summary: string;
}

export interface CampaignStats {
  battlesWon: number;
  battlesLost: number;
  enemiesDefeated: number;
  casualtiesTaken: number;
  territoriesConquered: number;
}

export interface ExpansionHooks {
  fleets: unknown[];
  technologies: string[];
  espionageAgents: unknown[];
  arenas: unknown[];
  sieges: unknown[];
}

export interface CampaignState {
  id: string;
  seed: number;
  difficulty: DifficultyId;
  commanderName: string;
  turn: number;
  yearBC: number;
  season: SeasonId;
  romeHoldTurns: number;
  factions: Record<FactionId, FactionState>;
  territories: Record<string, TerritoryState>;
  armies: Record<string, ArmyState>;
  politics: PoliticsState;
  lastTurnReport: TurnReport | null;
  pendingEvent: GameEventDefinition | null;
  seenEventIds: string[];
  pendingBattle: PendingBattleContext | null;
  outcome: CampaignOutcome | null;
  stats: CampaignStats;
  armyMoveLog: Array<{ armyId: string; from: string; to: string; timestamp: number }>;
  expansions: ExpansionHooks;
}

/* ---- Tipos do Motor de Batalha Tática ---- */

export interface BattleTerrainFeature {
  id: string;
  type: 'colina' | 'floresta' | 'rio' | 'vau' | 'rochedo';
  x: number;
  y: number;
  radiusX: number;
  radiusY: number;
  elevation: number;
}

export type BattleUnitOrder =
  | 'idle'
  | 'move'
  | 'attack'
  | 'defend'
  | 'flank'
  | 'charge'
  | 'retreat';

export type BattleArmGroup = 'all' | 'infantry' | 'cavalry' | 'ranged';

export type OpeningDoctrineId =
  | 'custom'
  | 'martelo_bigorna'
  | 'pinca_canas'
  | 'defesa_terreno'
  | 'assalto_geral';

export type InfantryStrategyId =
  | 'avancar_linha'
  | 'sustentar_posicao'
  | 'choque_concentrado'
  | 'reserva_tatica';

export type CavalryStrategyId =
  | 'flanquear_norte'
  | 'flanquear_sul'
  | 'pinca_alas'
  | 'proteger_flancos'
  | 'carga_frontal';

export type RangedStrategyId =
  | 'apoio_linha'
  | 'focar_prioritarios'
  | 'escaramuca_segura';

export type PlannedOrderKind =
  | 'move'
  | 'attack'
  | 'defend'
  | 'flank'
  | 'charge'
  | 'fire_volley'
  | 'guard_flank';

export type TargetPriority = 'nearest' | 'high_value' | 'cavalry';

export interface UnitBattlePlan {
  kind: PlannedOrderKind;
  waypoints: Vec2[];
  targetUnitId?: string | null;
  targetPriority?: TargetPriority;
  delaySeconds?: number;
  desiredFacing?: number | null;
  label?: string;
}

export interface BattleArmStrategies {
  infantry: InfantryStrategyId | null;
  cavalry: CavalryStrategyId | null;
  ranged: RangedStrategyId | null;
}

export interface BattleUnit {
  id: string;
  sourceUnitId: string;
  sourceArmyId?: string;
  name: string;
  typeId: UnitTypeId;
  factionId: FactionId;
  side: 'player' | 'enemy';
  x: number;
  y: number;
  targetX: number;
  targetY: number;
  waypoints: Vec2[];
  facing: number;
  soldiers: number;
  initialSoldiers: number;
  maxSoldiers: number;
  visualSoldiers: number;
  attack: number;
  defense: number;
  speed: number;
  discipline: number;
  morale: number;
  maxMorale: number;
  fatigue: number;
  experience: number;
  range: number;
  formation: FormationId;
  order: BattleUnitOrder;
  targetUnitId: string | null;
  attackCooldown: number;
  isRouting: boolean;
  isRetreated?: boolean;
  isDestroyed: boolean;
  isEngaged: boolean;
  isCharging: boolean;
  kills: number;
  lastHitAngle: 'front' | 'flank' | 'rear' | null;
  lastHitTimer: number;
  animPhase: number;
  isGarrison?: boolean;
  desiredFacing?: number | null;
  groupMoveSpeed?: number | null;
  abilityCooldowns?: Partial<Record<BattleAbilityId, number>>;
  activeAbilities?: ActiveUnitAbility[];
  battlePlan?: UnitBattlePlan | null;
  planDelayRemaining?: number;
  targetPriority?: TargetPriority;
  guardFlank?: boolean;
}

export interface BattleProjectile {
  id: string;
  side: 'player' | 'enemy';
  startX: number;
  startY: number;
  x: number;
  y: number;
  targetX: number;
  targetY: number;
  targetUnitId: string;
  progress: number;
  speed: number;
  damage: number;
  arcHeight: number;
  kind: 'arrow' | 'fire_arrow' | 'javelin' | 'stone' | 'fire_stone';
}

export interface BattleCombatFlash {
  x: number;
  y: number;
  timer: number;
  label?: string;
  color: string;
}

export interface BattleResult {
  battleId: string;
  territoryId: string;
  territoryName: string;
  winnerSide: 'player' | 'enemy';
  playerWon: boolean;
  playerLosses: number;
  playerSurvivors: number;
  enemyLosses: number;
  enemySurvivors: number;
  xpGained: number;
  lootCaptured: number;
  territoryConquered: boolean;
  territoryLost: boolean;
  isPlayerAttacker: boolean;
  survivingPlayerUnits: Array<{ sourceUnitId: string; sourceArmyId?: string; soldiers: number; experience: number; morale: number }>;
  survivingEnemyUnits: Array<{ sourceUnitId: string; sourceArmyId?: string; soldiers: number; experience: number; morale: number }>;
  context: PendingBattleContext;
  durationSeconds: number;
  playerRoutedCount: number;
  playerRetreatedCount?: number;
  enemyRoutedCount: number;
  deployedPlayerUnitIds?: string[];
  deployedEnemyUnitIds?: string[];
  historicalBattleId?: string;
  historicalMeta?: HistoricalBattleMeta;
  playerInitialSoldiers?: number;
}

export interface BattleState {
  id: string;
  context: PendingBattleContext;
  territoryName: string;
  terrain: TerrainType;
  biome?: 'mediterranean' | 'forest' | 'arid';
  treeStyle?: 'cypress' | 'pine' | 'olive' | 'palm';
  environmentTheme?: BattleEnvironmentThemeId;
  weather: WeatherType;
  phase: BattlePhase;
  paused: boolean;
  speedMultiplier: 0.5 | 1 | 2 | 3;
  elapsedTime: number;
  fieldWidth: number;
  fieldHeight: number;
  features: BattleTerrainFeature[];
  playerCommanderSkill: number;
  enemyCommanderSkill: number;
  playerCombatMod: number;
  enemyCombatMod: number;
  units: BattleUnit[];
  projectiles: BattleProjectile[];
  flashes: BattleCombatFlash[];
  aiDecisionTimer: number;
  rngState: number;
  result: BattleResult | null;
  formationLock: boolean;
  deploymentPreset: DeploymentPresetId;
  playerHornCooldown: number;
  enemyHornCooldown: number;
  historicalMeta?: HistoricalBattleMeta;
  openingDoctrine?: OpeningDoctrineId;
  armStrategies?: BattleArmStrategies;
}

export type HistoricalDifficultyRating = 'moderada' | 'dificil' | 'lendaria';

export interface HistoricalBattleUnitSpec {
  typeId: UnitTypeId;
  soldiers?: number;
  experience?: number;
  name?: string;
}

export interface HistoricalBattleDefinition {
  id: string;
  order: number;
  title: string;
  yearLabel: string;
  era: string;
  location: string;
  enemyFactionId: FactionId;
  playerCommander: string;
  enemyCommander: string;
  playerCommanderSkill: number;
  enemyCommanderSkill: number;
  playerPortrait: string;
  enemyPortrait: string;
  difficultyRating: HistoricalDifficultyRating;
  terrain: TerrainType;
  biome: 'mediterranean' | 'forest' | 'arid';
  treeStyle: 'cypress' | 'pine' | 'olive' | 'palm';
  environmentTheme?: BattleEnvironmentThemeId;
  weather: WeatherType;
  playerDefaultPreset: DeploymentPresetId;
  enemyDefaultPreset: DeploymentPresetId;
  summary: string;
  historicalOutcome: string;
  tacticalTip: string;
  features: BattleTerrainFeature[];
  playerUnits: HistoricalBattleUnitSpec[];
  enemyUnits: HistoricalBattleUnitSpec[];
  seed: number;
}

export interface HistoricalBattleMeta {
  id: string;
  title: string;
  yearLabel: string;
  location: string;
  playerCommander: string;
  enemyCommander: string;
  historicalOutcome: string;
  tacticalTip: string;
  difficulty: DifficultyId;
}

export interface HistoricalBattleRecord {
  battleId: string;
  completed: boolean;
  bestDifficulty: DifficultyId | null;
  bestSurvivorsPct: number;
  bestDurationSeconds: number | null;
  attempts: number;
  victories: number;
  lastPlayedAt: number;
}

export interface SaveSlotMeta {
  id: string;
  name: string;
  updatedAt: number;
  isAutoSave: boolean;
  turn: number;
  yearBC: number;
  season: SeasonId;
  difficulty: DifficultyId;
  territoriesOwned: number;
  treasury: number;
}

export interface SaveRecord extends SaveSlotMeta {
  state: CampaignState;
}

export interface GameSettings {
  soundEnabled: boolean;
  soundVolume: number;
  atmosphereEnabled: boolean;
  showTips: boolean;
  defaultBattleSpeed: 1 | 2 | 3;
}
