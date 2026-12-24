import {
  DIFFICULTY_BY_ID,
  FACTION_BY_ID,
  SENATE_MISSION_DEFS,
  TERRITORY_DEFS,
  UNIT_BY_ID,
} from './dataRegistry';
import type {
  ArmyState,
  CampaignState,
  DifficultyId,
  FactionId,
  FactionState,
  TerritoryState,
  UnitInstance,
  UnitTypeId,
} from './types';

let uidCounter = 1;

export function makeUnit(typeId: UnitTypeId, prefix: string, experience = 1): UnitInstance {
  const def = UNIT_BY_ID[typeId];
  return {
    id: `${prefix}_${typeId}_${uidCounter++}`,
    typeId,
    soldiers: def.soldiers,
    maxSoldiers: def.soldiers,
    experience,
    morale: def.morale,
    fatigue: 0,
  };
}

export function createInitialCampaignState(
  difficulty: DifficultyId = 'legado',
  commanderName = 'Marco Aurélio Valério',
  seed = 26401,
): CampaignState {
  uidCounter = 1;
  const diff = DIFFICULTY_BY_ID[difficulty];

  const territories: Record<string, TerritoryState> = {};
  for (const def of TERRITORY_DEFS) {
    territories[def.id] = {
      id: def.id,
      ownerId: def.initialOwner,
      population: def.initialStats.population,
      wealth: def.initialStats.wealth,
      agriculture: def.initialStats.agriculture,
      recruitmentCap: def.initialStats.recruitmentCap,
      happiness: def.initialStats.happiness,
      loyalty: def.initialStats.loyalty,
      culture: def.initialStats.culture,
      taxLevel: def.initialStats.taxLevel,
      infrastructure: def.initialStats.infrastructure,
      garrisonPower: def.initialStats.garrisonPower,
      revoltRisk: Math.max(0, Math.round(100 - def.initialStats.happiness - def.initialStats.loyalty * 0.3)),
      buildings: [...def.initialStats.buildings],
      buildingQueue: null,
      recruitQueue: [],
      turnsSinceConquest: 10,
    };
  }

  const cleanName = commanderName.trim() || FACTION_BY_ID.rome.ruler.name;

  const factions: Record<FactionId, FactionState> = {
    rome: {
      id: 'rome',
      treasury: diff.startingTreasury,
      food: diff.startingFood,
      rulerName: cleanName,
      relations: {
        carthage: {
          targetFactionId: 'carthage',
          status: 'guerra',
          score: -60,
          tradeAgreement: false,
          militaryAccess: false,
          tributeFromTarget: 0,
          tributeToTarget: 0,
          vassalOf: null,
          lastResponse: 'A guerra pela Sicília começou. Cartago não recuará um passo.',
        },
        gaul: {
          targetFactionId: 'gaul',
          status: 'paz',
          score: -20,
          tradeAgreement: false,
          militaryAccess: false,
          tributeFromTarget: 0,
          tributeToTarget: 0,
          vassalOf: null,
          lastResponse: 'As tribos do norte observam a República com desconfiança.',
        },
      },
    },
    carthage: {
      id: 'carthage',
      treasury: 1150,
      food: 720,
      rulerName: FACTION_BY_ID.carthage.ruler.name,
      relations: {
        rome: {
          targetFactionId: 'rome',
          status: 'guerra',
          score: -60,
          tradeAgreement: false,
          militaryAccess: false,
          tributeFromTarget: 0,
          tributeToTarget: 0,
          vassalOf: null,
          lastResponse: 'Os mares pertencem a Cartago.',
        },
        gaul: {
          targetFactionId: 'gaul',
          status: 'paz',
          score: 12,
          tradeAgreement: true,
          militaryAccess: false,
          tributeFromTarget: 0,
          tributeToTarget: 0,
          vassalOf: null,
          lastResponse: 'Comerciantes mantêm boas trocas entre Gália e Hispânia.',
        },
      },
    },
    gaul: {
      id: 'gaul',
      treasury: 820,
      food: 680,
      rulerName: FACTION_BY_ID.gaul.ruler.name,
      relations: {
        rome: {
          targetFactionId: 'rome',
          status: 'paz',
          score: -20,
          tradeAgreement: false,
          militaryAccess: false,
          tributeFromTarget: 0,
          tributeToTarget: 0,
          vassalOf: null,
          lastResponse: 'Nossas espadas recordam Roma.',
        },
        carthage: {
          targetFactionId: 'carthage',
          status: 'paz',
          score: 12,
          tradeAgreement: true,
          militaryAccess: false,
          tributeFromTarget: 0,
          tributeToTarget: 0,
          vassalOf: null,
          lastResponse: 'A prata cartaginesa é bem-vinda nas feiras gaulesas.',
        },
      },
    },
  };

  const armies: Record<string, ArmyState> = {
    army_rome_1: {
      id: 'army_rome_1',
      name: 'Legião I Itálica',
      factionId: 'rome',
      territoryId: 'roma',
      general: {
        name: cleanName,
        commandSkill: 4,
        loyalty: 95,
        portrait: FACTION_BY_ID.rome.ruler.portrait,
      },
      posture: 'equilibrada',
      movementPoints: 2,
      maxMovementPoints: 2,
      units: [
        makeUnit('legionarios', 'r1', 2),
        makeUnit('legionarios', 'r1', 2),
        makeUnit('arqueiros', 'r1', 1),
        makeUnit('cavalaria', 'r1', 2),
        makeUnit('lanceiros', 'r1', 1),
      ],
    },
    army_rome_2: {
      id: 'army_rome_2',
      name: 'Legião II Campânia',
      factionId: 'rome',
      territoryId: 'campania',
      general: {
        name: 'Lúcio Cornélio Cipião',
        commandSkill: 3,
        loyalty: 88,
        portrait: './assets/images/portrait_general_scipio.jpg',
      },
      posture: 'ofensiva',
      movementPoints: 1,
      maxMovementPoints: 1,
      units: [
        makeUnit('legionarios', 'r2', 1),
        makeUnit('infantaria_leve', 'r2', 1),
        makeUnit('arqueiros', 'r2', 1),
        makeUnit('cavalaria', 'r2', 1),
      ],
    },
    army_carthage_1: {
      id: 'army_carthage_1',
      name: 'Guarda da Sicília',
      factionId: 'carthage',
      territoryId: 'sicilia',
      general: {
        name: 'Hanão, o Estrategista',
        commandSkill: 3,
        loyalty: 82,
        portrait: FACTION_BY_ID.carthage.ruler.portrait,
      },
      posture: 'defensiva',
      movementPoints: 1,
      maxMovementPoints: 1,
      units: [
        makeUnit('infantaria_pesada', 'c1', 1),
        makeUnit('lanceiros', 'c1', 1),
        makeUnit('arqueiros', 'c1', 1),
      ],
    },
    army_carthage_2: {
      id: 'army_carthage_2',
      name: 'Exército de Cartago',
      factionId: 'carthage',
      territoryId: 'cartago',
      general: {
        name: 'Amílcar Barca',
        commandSkill: 4,
        loyalty: 95,
        portrait: FACTION_BY_ID.carthage.ruler.portrait,
      },
      posture: 'equilibrada',
      movementPoints: 1,
      maxMovementPoints: 1,
      units: [
        makeUnit('infantaria_pesada', 'c2', 2),
        makeUnit('elefantes_guerra', 'c2', 1),
        makeUnit('cavalaria', 'c2', 2),
        makeUnit('arqueiros', 'c2', 1),
      ],
    },
    army_carthage_3: {
      id: 'army_carthage_3',
      name: 'Guarnição Ibérica',
      factionId: 'carthage',
      territoryId: 'hispania',
      general: {
        name: 'Asdrúbal',
        commandSkill: 3,
        loyalty: 84,
        portrait: FACTION_BY_ID.carthage.ruler.portrait,
      },
      posture: 'defensiva',
      movementPoints: 1,
      maxMovementPoints: 1,
      units: [
        makeUnit('auxiliares', 'c3', 1),
        makeUnit('infantaria_leve', 'c3', 1),
        makeUnit('lanceiros', 'c3', 1),
      ],
    },
    army_gaul_1: {
      id: 'army_gaul_1',
      name: 'Horda Cisalpina',
      factionId: 'gaul',
      territoryId: 'cisalpina',
      general: {
        name: 'Vercingetórix dos Boios',
        commandSkill: 2,
        loyalty: 80,
        portrait: FACTION_BY_ID.gaul.ruler.portrait,
      },
      posture: 'equilibrada',
      movementPoints: 1,
      maxMovementPoints: 1,
      units: [
        makeUnit('infantaria_leve', 'g1', 1),
        makeUnit('infantaria_leve', 'g1', 1),
        makeUnit('lanceiros', 'g1', 1),
      ],
    },
    army_gaul_2: {
      id: 'army_gaul_2',
      name: 'Bando de Breno',
      factionId: 'gaul',
      territoryId: 'galia',
      general: {
        name: 'Breno dos Arvernos',
        commandSkill: 4,
        loyalty: 92,
        portrait: FACTION_BY_ID.gaul.ruler.portrait,
      },
      posture: 'ofensiva',
      movementPoints: 1,
      maxMovementPoints: 1,
      units: [
        makeUnit('infantaria_pesada', 'g2', 2),
        makeUnit('cavalaria', 'g2', 1),
        makeUnit('arqueiros', 'g2', 1),
      ],
    },
    army_gaul_3: {
      id: 'army_gaul_3',
      name: 'Guerreiros do Reno',
      factionId: 'gaul',
      territoryId: 'germania',
      general: {
        name: 'Segovax',
        commandSkill: 2,
        loyalty: 78,
        portrait: FACTION_BY_ID.gaul.ruler.portrait,
      },
      posture: 'defensiva',
      movementPoints: 1,
      maxMovementPoints: 1,
      units: [
        makeUnit('infantaria_leve', 'g3', 1),
        makeUnit('auxiliares', 'g3', 1),
        makeUnit('lanceiros', 'g3', 1),
      ],
    },
  };

  return {
    id: `camp_${Date.now()}`,
    seed,
    difficulty,
    commanderName: cleanName,
    turn: 1,
    yearBC: 264,
    season: 'primavera',
    romeHoldTurns: 0,
    factions,
    territories,
    armies,
    politics: {
      rankId: 'tribuno',
      prestigioMilitar: 15,
      popularidade: 58,
      influenciaSenado: 52,
      lealdadeTropas: 86,
      reputacaoDiplomatica: 55,
      prosperidadeEconomica: 60,
      buildingsCompletedTotal: 0,
      missions: SENATE_MISSION_DEFS.map((m) => ({
        id: m.id,
        completed: false,
        rewarded: false,
      })),
      usedActionsThisTurn: [],
    },
    lastTurnReport: null,
    pendingEvent: null,
    seenEventIds: [],
    pendingBattle: null,
    outcome: null,
    stats: {
      battlesWon: 0,
      battlesLost: 0,
      enemiesDefeated: 0,
      casualtiesTaken: 0,
      territoriesConquered: 0,
    },
    armyMoveLog: [],
    expansions: {
      fleets: [],
      technologies: [],
      espionageAgents: [],
      arenas: [],
      sieges: [],
    },
  };
}
