import {
  ALL_FACTION_IDS,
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
  DiplomaticRelation,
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

function makeRelation(
  targetFactionId: FactionId,
  status: DiplomaticRelation['status'] = 'paz',
  score = 0,
  tradeAgreement = false,
  lastResponse = 'Observam nossas fronteiras com cautela.',
): DiplomaticRelation {
  return {
    targetFactionId,
    status,
    score,
    tradeAgreement,
    militaryAccess: false,
    tributeFromTarget: 0,
    tributeToTarget: 0,
    vassalOf: null,
    lastResponse,
  };
}

function buildInitialRelations(): Record<FactionId, Record<string, DiplomaticRelation>> {
  const matrix = {} as Record<FactionId, Record<string, DiplomaticRelation>>;
  for (const a of ALL_FACTION_IDS) {
    matrix[a] = {};
    for (const b of ALL_FACTION_IDS) {
      if (a === b) continue;
      matrix[a][b] = makeRelation(b);
    }
  }

  const setPair = (
    a: FactionId,
    b: FactionId,
    status: DiplomaticRelation['status'],
    score: number,
    trade: boolean,
    msgAtoB: string,
    msgBtoA: string,
  ) => {
    matrix[a][b] = makeRelation(b, status, score, trade, msgAtoB);
    matrix[b][a] = makeRelation(a, status, score, trade, msgBtoA);
  };

  setPair(
    'rome',
    'carthage',
    'guerra',
    -60,
    false,
    'A Primeira Guerra Púnica irrompeu. Cartago não recuará um passo no Mediterrâneo.',
    'Os mares pertencem a Cartago.',
  );
  setPair(
    'egypt',
    'seleucid',
    'guerra',
    -55,
    false,
    'As Guerras Sírias reacenderam pelo controle da Síria e do Levante.',
    'Os domínios da Síria pertencem ao Império Selêucida.',
  );
  setPair(
    'rome',
    'egypt',
    'paz',
    25,
    true,
    'Alexandria celebra o tratado de amizade e comércio firmado com o Senado.',
    'Os grãos e papiros do Nilo navegam em paz até Óstia.',
  );
  setPair(
    'rome',
    'gaul',
    'paz',
    -20,
    false,
    'As tribos do norte observam a República com desconfiança.',
    'Nossas espadas recordam Roma.',
  );
  setPair(
    'rome',
    'macedon',
    'paz',
    -10,
    false,
    'A corte de Pela vigia o interesse romano sobre o Adriático.',
    'A falange macedônia guarda a Hélade.',
  );
  setPair(
    'rome',
    'seleucid',
    'paz',
    0,
    false,
    'As notícias de Antioquia chegam como ecos distantes à Cúria.',
    'O Rei da Ásia observa o ocidente com indiferença.',
  );
  setPair(
    'carthage',
    'gaul',
    'paz',
    12,
    true,
    'Comerciantes mantêm boas trocas entre Gália e Hispânia.',
    'A prata cartaginesa é bem-vinda nas feiras gaulesas.',
  );
  setPair(
    'macedon',
    'seleucid',
    'paz',
    18,
    true,
    'As dinastias helenísticas preservam laços comerciais no Egeu.',
    'O Egeu prospera sob nossos tratados.',
  );

  return matrix;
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
  const relations = buildInitialRelations();

  const factions: Record<FactionId, FactionState> = {
    rome: {
      id: 'rome',
      treasury: diff.startingTreasury,
      food: diff.startingFood,
      rulerName: cleanName,
      relations: relations.rome,
    },
    carthage: {
      id: 'carthage',
      treasury: 1180,
      food: 760,
      rulerName: FACTION_BY_ID.carthage.ruler.name,
      relations: relations.carthage,
    },
    gaul: {
      id: 'gaul',
      treasury: 960,
      food: 820,
      rulerName: FACTION_BY_ID.gaul.ruler.name,
      relations: relations.gaul,
    },
    macedon: {
      id: 'macedon',
      treasury: 980,
      food: 680,
      rulerName: FACTION_BY_ID.macedon.ruler.name,
      relations: relations.macedon,
    },
    egypt: {
      id: 'egypt',
      treasury: 1320,
      food: 960,
      rulerName: FACTION_BY_ID.egypt.ruler.name,
      relations: relations.egypt,
    },
    seleucid: {
      id: 'seleucid',
      treasury: 1240,
      food: 880,
      rulerName: FACTION_BY_ID.seleucid.ruler.name,
      relations: relations.seleucid,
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
        makeUnit('guarda_pretoriana', 'r1', 2),
        makeUnit('arqueiros', 'r1', 1),
        makeUnit('cavalaria', 'r1', 2),
        makeUnit('lanceiros', 'r1', 1),
      ],
    },
    army_rome_2: {
      id: 'army_rome_2',
      name: 'Legião II Consular',
      factionId: 'rome',
      territoryId: 'roma',
      general: {
        name: 'Lúcio Cornélio Cipião',
        commandSkill: 3,
        loyalty: 90,
        portrait: './assets/images/portrait_general_scipio.jpg',
      },
      posture: 'ofensiva',
      movementPoints: 2,
      maxMovementPoints: 2,
      units: [
        makeUnit('legionarios', 'r2', 1),
        makeUnit('infantaria_leve', 'r2', 1),
        makeUnit('arqueiros', 'r2', 1),
        makeUnit('cavalaria', 'r2', 1),
      ],
    },
    army_carthage_1: {
      id: 'army_carthage_1',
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
        makeUnit('batalhao_sagrado', 'c1', 2),
        makeUnit('elefantes_guerra', 'c1', 1),
        makeUnit('cavalaria', 'c1', 2),
        makeUnit('arqueiros', 'c1', 1),
      ],
    },
    army_carthage_2: {
      id: 'army_carthage_2',
      name: 'Guarnição Ibérica',
      factionId: 'carthage',
      territoryId: 'hispania',
      general: {
        name: 'Asdrúbal',
        commandSkill: 3,
        loyalty: 85,
        portrait: FACTION_BY_ID.carthage.ruler.portrait,
      },
      posture: 'defensiva',
      movementPoints: 1,
      maxMovementPoints: 1,
      units: [
        makeUnit('auxiliares', 'c2', 1),
        makeUnit('infantaria_leve', 'c2', 1),
        makeUnit('lanceiros', 'c2', 1),
      ],
    },
    army_gaul_1: {
      id: 'army_gaul_1',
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
        makeUnit('guerreiros_jurados', 'g1', 2),
        makeUnit('cavalaria', 'g1', 1),
        makeUnit('arqueiros', 'g1', 1),
      ],
    },
    army_gaul_2: {
      id: 'army_gaul_2',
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
        makeUnit('infantaria_leve', 'g2', 1),
        makeUnit('auxiliares', 'g2', 1),
        makeUnit('lanceiros', 'g2', 1),
      ],
    },
    army_gaul_3: {
      id: 'army_gaul_3',
      name: 'Clãs da Britânia',
      factionId: 'gaul',
      territoryId: 'britania',
      general: {
        name: 'Carataco',
        commandSkill: 2,
        loyalty: 80,
        portrait: FACTION_BY_ID.gaul.ruler.portrait,
      },
      posture: 'defensiva',
      movementPoints: 1,
      maxMovementPoints: 1,
      units: [
        makeUnit('infantaria_leve', 'g3', 1),
        makeUnit('auxiliares', 'g3', 1),
        makeUnit('arqueiros', 'g3', 1),
      ],
    },
    army_gaul_4: {
      id: 'army_gaul_4',
      name: 'Falange dos Cárpatos',
      factionId: 'gaul',
      territoryId: 'dacia',
      general: {
        name: 'Dromiquetes',
        commandSkill: 3,
        loyalty: 82,
        portrait: FACTION_BY_ID.gaul.ruler.portrait,
      },
      posture: 'defensiva',
      movementPoints: 1,
      maxMovementPoints: 1,
      units: [
        makeUnit('infantaria_leve', 'g4', 1),
        makeUnit('lanceiros', 'g4', 1),
        makeUnit('cavalaria', 'g4', 1),
      ],
    },
    army_macedon_1: {
      id: 'army_macedon_1',
      name: 'Falange Real de Pela',
      factionId: 'macedon',
      territoryId: 'macedonia',
      general: {
        name: 'Antígono II Gônatas',
        commandSkill: 4,
        loyalty: 95,
        portrait: FACTION_BY_ID.macedon.ruler.portrait,
      },
      posture: 'defensiva',
      movementPoints: 2,
      maxMovementPoints: 2,
      units: [
        makeUnit('lanceiros', 'm1', 2),
        makeUnit('infantaria_pesada', 'm1', 2),
        makeUnit('companheiros_reais', 'm1', 2),
        makeUnit('arqueiros', 'm1', 1),
      ],
    },
    army_macedon_2: {
      id: 'army_macedon_2',
      name: 'Guarda de Corinto e Atenas',
      factionId: 'macedon',
      territoryId: 'grecia',
      general: {
        name: 'Árato de Sicião',
        commandSkill: 3,
        loyalty: 84,
        portrait: FACTION_BY_ID.macedon.ruler.portrait,
      },
      posture: 'defensiva',
      movementPoints: 1,
      maxMovementPoints: 1,
      units: [
        makeUnit('lanceiros', 'm2', 1),
        makeUnit('auxiliares', 'm2', 1),
        makeUnit('arqueiros', 'm2', 1),
      ],
    },
    army_egypt_1: {
      id: 'army_egypt_1',
      name: 'Guarda de Alexandria',
      factionId: 'egypt',
      territoryId: 'egito',
      general: {
        name: 'Ptolomeu II Filadelfo',
        commandSkill: 3,
        loyalty: 95,
        portrait: FACTION_BY_ID.egypt.ruler.portrait,
      },
      posture: 'equilibrada',
      movementPoints: 1,
      maxMovementPoints: 1,
      units: [
        makeUnit('infantaria_pesada', 'e1', 2),
        makeUnit('lanceiros', 'e1', 1),
        makeUnit('arqueiros', 'e1', 2),
        makeUnit('carros_guerra', 'e1', 1),
      ],
    },
    army_egypt_2: {
      id: 'army_egypt_2',
      name: 'Exército da Judeia',
      factionId: 'egypt',
      territoryId: 'judeia',
      general: {
        name: 'Sóstrato de Cnido',
        commandSkill: 3,
        loyalty: 84,
        portrait: FACTION_BY_ID.egypt.ruler.portrait,
      },
      posture: 'defensiva',
      movementPoints: 1,
      maxMovementPoints: 1,
      units: [
        makeUnit('lanceiros', 'e2', 1),
        makeUnit('auxiliares', 'e2', 1),
        makeUnit('cavalaria', 'e2', 1),
      ],
    },
    army_seleucid_1: {
      id: 'army_seleucid_1',
      name: 'Exército Real de Antioquia',
      factionId: 'seleucid',
      territoryId: 'siria',
      general: {
        name: 'Antíoco I Sóter',
        commandSkill: 4,
        loyalty: 95,
        portrait: FACTION_BY_ID.seleucid.ruler.portrait,
      },
      posture: 'ofensiva',
      movementPoints: 1,
      maxMovementPoints: 1,
      units: [
        makeUnit('infantaria_pesada', 's1', 2),
        makeUnit('elefantes_guerra', 's1', 1),
        makeUnit('catafractarios', 's1', 2),
        makeUnit('arqueiros', 's1', 1),
      ],
    },
    army_seleucid_2: {
      id: 'army_seleucid_2',
      name: 'Satrapia da Anatólia',
      factionId: 'seleucid',
      territoryId: 'asia_menor',
      general: {
        name: 'Aqueu',
        commandSkill: 3,
        loyalty: 82,
        portrait: FACTION_BY_ID.seleucid.ruler.portrait,
      },
      posture: 'equilibrada',
      movementPoints: 1,
      maxMovementPoints: 1,
      units: [
        makeUnit('lanceiros', 's2', 1),
        makeUnit('infantaria_pesada', 's2', 1),
        makeUnit('cavalaria', 's2', 1),
      ],
    },
    army_seleucid_3: {
      id: 'army_seleucid_3',
      name: 'Guarda da Babilônia',
      factionId: 'seleucid',
      territoryId: 'mesopotamia',
      general: {
        name: 'Seleuco',
        commandSkill: 3,
        loyalty: 86,
        portrait: FACTION_BY_ID.seleucid.ruler.portrait,
      },
      posture: 'defensiva',
      movementPoints: 1,
      maxMovementPoints: 1,
      units: [
        makeUnit('auxiliares', 's3', 1),
        makeUnit('arqueiros', 's3', 1),
        makeUnit('cavalaria', 's3', 1),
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
