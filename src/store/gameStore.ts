import { FACTION_DEFS, HISTORICAL_BATTLE_BY_ID, TERRITORY_DEFS } from '@/core/dataRegistry';
import { create } from 'zustand';
import { createInitialCampaignState } from '@/core/createInitialState';
import {
  applyBattleOutcome,
  applyPlayerDeploymentPreset,
  createBattleState,
  finishBattle,
  issueAttackNearestOrder,
  issueAttackOrder,
  issueDefendOrder,
  issueFlankOrder,
  issueLineMoveOrder,
  issueMoveOrder,
  issueRetreatOrder,
  moveDeploymentUnit,
  setUnitsFormation,
  startBattleCombat,
  toggleBattleFormationLock,
} from '@/battle/battleEngine';
import { isMountedOrBeastType } from '@/battle/armyDeployment';
import {
  applyCavalryStrategy,
  applyInfantryStrategy,
  applyOpeningDoctrine,
  applyRangedStrategy,
  clearBattlePlan,
  getUnitsByArm,
  setUnitsManualPlanAttack,
  setUnitsManualPlanLine,
  setUnitsManualPlanWaypoint,
  setUnitsPlannedOrder,
} from '@/battle/battlePlan';
import { activateCommanderHorn, activateUnitAbility } from '@/battle/battleAbilities';
import {
  createHistoricalBattleState,
  recordHistoricalBattleOutcome,
} from '@/historical/historicalBattleEngine';
import {
  performDiplomaticAction,
  type DiplomaticActionType,
} from '@/diplomacy/diplomacySystem';
import { setTerritoryTaxLevel, startBuildingConstruction } from '@/economy/economySystem';
import { processEndTurn } from '@/engine/turnEngine';
import {
  mergeArmiesInTerritory,
  moveArmyToTerritory,
  recruitUnitInTerritory,
  renameArmyGeneral,
  setArmyPosture,
  splitArmy,
} from '@/military/militarySystem';
import {
  performPoliticalAction,
  resolveEventChoice,
  type PoliticalActionId,
} from '@/politics/politicsSystem';
import {
  DEFAULT_SETTINGS,
  deleteSave,
  listSaves,
  loadGame,
  loadHistoricalProgress,
  loadSettings,
  saveGame,
  saveHistoricalProgress,
  saveSettings,
} from '@/storage/saveManager';
import { soundSystem } from '@/systems/soundSystem';
import type {
  ArmyPosture,
  BattleAbilityId,
  BattleArmGroup,
  BattleResult,
  BattleState,
  BuildingId,
  CampaignState,
  CavalryStrategyId,
  DeploymentPresetId,
  DifficultyId,
  FactionId,
  FormationId,
  GameSettings,
  HistoricalBattleRecord,
  InfantryStrategyId,
  OpeningDoctrineId,
  RangedStrategyId,
  SaveSlotMeta,
  TaxLevel,
  UnitTypeId,
} from '@/core/types';

export type ScreenId =
  | 'menu'
  | 'new_campaign'
  | 'historical_battles'
  | 'perf_lab'
  | 'campaign'
  | 'battle'
  | 'endgame';
export type ActiveModalId =
  | 'none'
  | 'finance'
  | 'military'
  | 'diplomacy'
  | 'politics'
  | 'save_load'
  | 'settings'
  | 'turn_report'
  | 'battle_report'
  | 'event';

export interface ToastMessage {
  id: string;
  text: string;
  kind: 'info' | 'success' | 'warning';
}

export interface MapCameraCommand {
  type: 'zoom_in' | 'zoom_out' | 'center_rome' | 'focus_territory';
  territoryId?: string;
  seq: number;
}

interface GameStoreState {
  screen: ScreenId;
  activeModal: ActiveModalId;
  campaign: CampaignState | null;
  selectedTerritoryId: string | null;
  selectedArmyId: string | null;
  hoveredTerritoryId: string | null;
  hoverScreenPos: { x: number; y: number };
  battle: BattleState | null;
  battleSnapshotVersion: number;
  battleInstanceSeq: number;
  selectedBattleUnitIds: string[];
  lastBattleResult: BattleResult | null;
  historicalProgress: Record<string, HistoricalBattleRecord>;
  activeHistoricalBattleId: string | null;
  activeHistoricalDifficulty: DifficultyId;
  saves: SaveSlotMeta[];
  settings: GameSettings;
  toasts: ToastMessage[];
  cameraCommand: MapCameraCommand | null;
  battleCameraFocus: { x: number; y: number; seq: number } | null;
  pendingWarConfirmation: {
    armyId: string;
    targetTerritoryId: string;
    targetFactionId: FactionId;
  } | null;

  // Boot / Persistência
  initApp: () => Promise<void>;
  refreshSaves: () => Promise<void>;
  updateSettings: (patch: Partial<GameSettings>) => Promise<void>;
  saveCurrentCampaign: (slotId: string, name: string, isAuto?: boolean) => Promise<void>;
  loadCampaignSlot: (slotId: string) => Promise<void>;
  deleteCampaignSlot: (slotId: string) => Promise<void>;

  // Navegação
  setScreen: (screen: ScreenId) => void;
  setActiveModal: (modal: ActiveModalId) => void;
  pushToast: (text: string, kind?: ToastMessage['kind']) => void;
  dismissToast: (id: string) => void;

  // Campanha
  startNewCampaign: (difficulty: DifficultyId, commanderName: string) => void;
  selectTerritory: (territoryId: string | null) => void;
  selectArmy: (armyId: string | null) => void;
  setHoveredTerritory: (territoryId: string | null, x?: number, y?: number) => void;
  issueCameraCommand: (type: MapCameraCommand['type'], territoryId?: string) => void;

  // Economia e Administração
  changeTaxLevel: (territoryId: string, level: TaxLevel) => void;
  buildInTerritory: (territoryId: string, buildingId: BuildingId) => void;

  // Militar
  recruitInTerritory: (territoryId: string, unitTypeId: UnitTypeId) => void;
  requestArmyMove: (armyId: string, targetTerritoryId: string) => void;
  confirmWarAndMove: () => void;
  cancelWarConfirmation: () => void;
  moveArmy: (armyId: string, targetTerritoryId: string, autoDeclareWar?: boolean) => void;
  changeArmyPosture: (armyId: string, posture: ArmyPosture) => void;
  renameGeneral: (armyId: string, name: string) => void;
  splitSelectedArmy: (armyId: string) => void;
  mergeSelectedArmies: (primaryId: string, secondaryId: string) => void;

  // Turnos, Diplomacia, Política e Eventos
  endTurn: () => void;
  diplomacyAction: (targetId: FactionId, action: DiplomaticActionType) => void;
  politicsAction: (action: PoliticalActionId) => void;
  chooseEventOption: (choiceId: string) => void;

  // Batalhas Históricas (Avulsas)
  startHistoricalBattle: (battleId: string, difficulty: DifficultyId) => void;
  replayHistoricalBattle: () => void;
  exitHistoricalBattleToCatalog: () => void;

  // Batalha Tática
  openPendingBattle: () => void;
  bumpBattleSnapshot: () => void;
  setSelectedBattleUnits: (ids: string[]) => void;
  beginBattleCombat: () => void;
  toggleBattlePause: () => void;
  setBattleSpeed: (speed: 0.5 | 1 | 2 | 3) => void;
  repositionDeploymentUnit: (unitId: string, x: number, y: number) => void;
  applyDeploymentPresetAction: (preset: DeploymentPresetId) => void;
  selectBattleUnitsByArm: (arm: BattleArmGroup) => void;
  applyOpeningDoctrineAction: (doctrine: OpeningDoctrineId) => void;
  applyArmStrategyAction: (
    arm: 'infantry' | 'cavalry' | 'ranged',
    strategy: InfantryStrategyId | CavalryStrategyId | RangedStrategyId,
  ) => void;
  planMoveWaypoint: (x: number, y: number, append?: boolean) => void;
  planLineFormationMove: (startX: number, startY: number, endX: number, endY: number) => void;
  planAttackUnit: (targetId: string, append?: boolean) => void;
  clearBattlePlanAction: (onlySelected?: boolean) => void;
  toggleFormationLock: () => void;
  changeSelectedFormation: (formation: FormationId) => void;
  commandMoveUnits: (x: number, y: number) => void;
  commandLineFormationMove: (startX: number, startY: number, endX: number, endY: number) => void;
  focusBattleCamera: (worldX: number, worldY: number) => void;
  commandAttackUnit: (targetId: string, isCharge?: boolean) => void;
  commandAttackNearest: () => void;
  commandDefendUnits: () => void;
  commandFlankUnits: () => void;
  commandChargeUnits: () => void;
  commandFireVolley: () => void;
  commandRetreatUnits: () => void;
  triggerUnitAbility: (abilityId: BattleAbilityId) => void;
  triggerCommanderHorn: () => void;
  concludeBattleAndReturn: () => void;
}

let toastSeq = 1;
let camSeq = 1;
let battleCamSeq = 1;

export const useGameStore = create<GameStoreState>((set, get) => ({
  screen: 'menu',
  activeModal: 'none',
  campaign: null,
  selectedTerritoryId: 'roma',
  selectedArmyId: 'army_rome_1',
  hoveredTerritoryId: null,
  hoverScreenPos: { x: 0, y: 0 },
  battle: null,
  battleSnapshotVersion: 0,
  battleInstanceSeq: 0,
  selectedBattleUnitIds: [],
  lastBattleResult: null,
  historicalProgress: {},
  activeHistoricalBattleId: null,
  activeHistoricalDifficulty: 'legado',
  saves: [],
  settings: DEFAULT_SETTINGS,
  toasts: [],
  cameraCommand: null,
  battleCameraFocus: null,
  pendingWarConfirmation: null,

  initApp: async () => {
    try {
      const [settings, saves, historicalProgress] = await Promise.all([
        loadSettings(),
        listSaves(),
        loadHistoricalProgress(),
      ]);
      soundSystem.setConfig(settings.soundEnabled, settings.soundVolume);
      set({ settings, saves, historicalProgress });
    } catch {
      // Fallback seguro caso IndexedDB não esteja disponível
    }
  },

  refreshSaves: async () => {
    try {
      const saves = await listSaves();
      set({ saves });
    } catch {
      // ignore
    }
  },

  updateSettings: async (patch) => {
    const next = { ...get().settings, ...patch };
    soundSystem.setConfig(next.soundEnabled, next.soundVolume);
    set({ settings: next });
    try {
      await saveSettings(next);
    } catch {
      // ignore
    }
  },

  saveCurrentCampaign: async (slotId, name, isAuto = false) => {
    const { campaign } = get();
    if (!campaign) return;
    try {
      await saveGame(slotId, name, campaign, isAuto);
      const saves = await listSaves();
      set({ saves });
      if (!isAuto) {
        soundSystem.play('coin');
        get().pushToast('Campanha salva com sucesso no IndexedDB.', 'success');
      }
    } catch {
      if (!isAuto) {
        get().pushToast('Falha ao salvar campanha localmente.', 'warning');
      }
    }
  },

  loadCampaignSlot: async (slotId) => {
    try {
      const rec = await loadGame(slotId);
      if (!rec) {
        get().pushToast('Salvamento não encontrado.', 'warning');
        return;
      }
      const hasAllTerritories = TERRITORY_DEFS.every((t) => Boolean(rec.state.territories?.[t.id]));
      const hasAllFactions = FACTION_DEFS.every((f) => Boolean(rec.state.factions?.[f.id]));
      if (!hasAllTerritories || !hasAllFactions) {
        get().pushToast(
          'Este salvamento pertence a uma versão anterior (8 regiões). Inicie uma nova campanha no mapa completo de 14 regiões.',
          'warning',
        );
        return;
      }
      soundSystem.play('turn');
      const firstRomeArmy = Object.values(rec.state.armies).find((a) => a.factionId === 'rome');
      set({
        campaign: rec.state,
        screen: rec.state.outcome ? 'endgame' : 'campaign',
        activeModal: 'none',
        selectedTerritoryId: 'roma',
        selectedArmyId: firstRomeArmy?.id ?? null,
        battle: null,
        lastBattleResult: null,
      });
      get().pushToast(`Campanha "${rec.name}" carregada.`, 'success');
    } catch {
      get().pushToast('Erro ao carregar o salvamento.', 'warning');
    }
  },

  deleteCampaignSlot: async (slotId) => {
    try {
      await deleteSave(slotId);
      const saves = await listSaves();
      set({ saves });
      get().pushToast('Salvamento excluído.', 'info');
    } catch {
      get().pushToast('Erro ao excluir salvamento.', 'warning');
    }
  },

  setScreen: (screen) => set({ screen, activeModal: 'none', hoveredTerritoryId: null }),
  setActiveModal: (activeModal) => {
    soundSystem.play('click');
    set({ activeModal, hoveredTerritoryId: null });
  },

  pushToast: (text, kind = 'info') => {
    const id = `toast_${toastSeq++}`;
    set((s) => ({ toasts: [...s.toasts.slice(-3), { id, text, kind }] }));
    setTimeout(() => {
      get().dismissToast(id);
    }, 4200);
  },

  dismissToast: (id) =>
    set((s) => ({ toasts: s.toasts.filter((t) => t.id !== id) })),

  startNewCampaign: (difficulty, commanderName) => {
    const campaign = createInitialCampaignState(difficulty, commanderName);
    soundSystem.play('horn');
    set({
      campaign,
      screen: 'campaign',
      activeModal: 'none',
      selectedTerritoryId: 'roma',
      selectedArmyId: 'army_rome_1',
      hoveredTerritoryId: null,
      battle: null,
      lastBattleResult: null,
      cameraCommand: { type: 'center_rome', seq: camSeq++ },
    });
    void get().saveCurrentCampaign('autosave', 'Auto-Save — Turno 1', true);
  },

  selectTerritory: (territoryId) => {
    const { campaign } = get();
    if (!campaign || !territoryId) {
      set({ selectedTerritoryId: territoryId, hoveredTerritoryId: null });
      return;
    }
    const armiesHere = Object.values(campaign.armies).filter(
      (a) => a.territoryId === territoryId && a.factionId === 'rome',
    );
    set({
      selectedTerritoryId: territoryId,
      selectedArmyId: armiesHere[0]?.id ?? get().selectedArmyId,
      hoveredTerritoryId: null,
    });
  },

  selectArmy: (armyId) => {
    const { campaign } = get();
    if (!campaign || !armyId) {
      set({ selectedArmyId: armyId });
      return;
    }
    const army = campaign.armies[armyId];
    set({
      selectedArmyId: armyId,
      selectedTerritoryId: army?.territoryId ?? get().selectedTerritoryId,
    });
  },

  setHoveredTerritory: (hoveredTerritoryId, x = 0, y = 0) =>
    set({ hoveredTerritoryId, hoverScreenPos: { x, y } }),

  issueCameraCommand: (type, territoryId) =>
    set({ cameraCommand: { type, territoryId, seq: camSeq++ } }),

  changeTaxLevel: (territoryId, level) => {
    const { campaign } = get();
    if (!campaign) return;
    soundSystem.play('click');
    set({ campaign: setTerritoryTaxLevel(campaign, territoryId, level) });
  },

  buildInTerritory: (territoryId, buildingId) => {
    const { campaign } = get();
    if (!campaign) return;
    const res = startBuildingConstruction(campaign, territoryId, buildingId);
    if (res.ok) {
      soundSystem.play('coin');
      set({ campaign: res.state });
      get().pushToast(res.message, 'success');
    } else {
      get().pushToast(res.message, 'warning');
    }
  },

  recruitInTerritory: (territoryId, unitTypeId) => {
    const { campaign } = get();
    if (!campaign) return;
    const res = recruitUnitInTerritory(campaign, territoryId, unitTypeId);
    if (res.ok) {
      soundSystem.play('march');
      set({ campaign: res.state });
      get().pushToast(res.message, 'success');
    } else {
      get().pushToast(res.message, 'warning');
    }
  },

  requestArmyMove: (armyId, targetTerritoryId) => {
    const { campaign } = get();
    if (!campaign) return;
    const army = campaign.armies[armyId];
    const target = campaign.territories[targetTerritoryId];
    if (!army || !target) return;
    if (army.movementPoints <= 0) {
      get().pushToast('Sem pontos de movimento neste turno.', 'warning');
      return;
    }
    if (target.ownerId !== army.factionId) {
      const rel = campaign.factions[army.factionId].relations[target.ownerId];
      const hasAccess = rel?.status === 'alianca' || rel?.militaryAccess;
      if (rel?.status !== 'guerra' && !hasAccess) {
        soundSystem.play('click');
        set({
          hoveredTerritoryId: null,
          pendingWarConfirmation: {
            armyId,
            targetTerritoryId,
            targetFactionId: target.ownerId,
          },
        });
        return;
      }
    }
    get().moveArmy(armyId, targetTerritoryId, false);
  },

  confirmWarAndMove: () => {
    const pending = get().pendingWarConfirmation;
    if (!pending) return;
    set({ pendingWarConfirmation: null });
    get().moveArmy(pending.armyId, pending.targetTerritoryId, true);
  },

  cancelWarConfirmation: () => {
    soundSystem.play('click');
    set({ pendingWarConfirmation: null });
  },

  moveArmy: (armyId, targetTerritoryId, autoDeclareWar = false) => {
    const { campaign } = get();
    if (!campaign) return;
    const res = moveArmyToTerritory(campaign, armyId, targetTerritoryId, autoDeclareWar);
    if (!res.ok) {
      get().pushToast(res.message, 'warning');
      return;
    }
    soundSystem.play(res.battleTriggered ? 'horn' : 'march');
    set({
      campaign: res.state,
      selectedTerritoryId: targetTerritoryId,
      selectedArmyId: armyId,
    });
    if (res.battleTriggered && res.state.pendingBattle) {
      get().openPendingBattle();
    } else {
      get().pushToast(res.message, 'info');
    }
  },

  changeArmyPosture: (armyId, posture) => {
    const { campaign } = get();
    if (!campaign) return;
    soundSystem.play('click');
    set({ campaign: setArmyPosture(campaign, armyId, posture) });
  },

  renameGeneral: (armyId, name) => {
    const { campaign } = get();
    if (!campaign) return;
    soundSystem.play('click');
    set({ campaign: renameArmyGeneral(campaign, armyId, name) });
    get().pushToast(`General nomeado: ${name.trim()}`, 'success');
  },

  splitSelectedArmy: (armyId) => {
    const { campaign } = get();
    if (!campaign) return;
    const res = splitArmy(campaign, armyId);
    if (res.ok) {
      soundSystem.play('march');
      set({ campaign: res.state, selectedArmyId: res.newArmyId ?? armyId });
      get().pushToast('Legião dividida em dois destacamentos.', 'info');
    }
  },

  mergeSelectedArmies: (primaryId, secondaryId) => {
    const { campaign } = get();
    if (!campaign) return;
    const res = mergeArmiesInTerritory(campaign, primaryId, secondaryId);
    if (res.ok) {
      soundSystem.play('march');
      set({ campaign: res.state, selectedArmyId: primaryId });
      get().pushToast('Legiões reunidas sob um só comando.', 'success');
    }
  },

  endTurn: () => {
    const { campaign } = get();
    if (!campaign || campaign.outcome) return;
    soundSystem.play('turn');
    const nextState = processEndTurn(campaign);
    set({ campaign: nextState });
    void get().saveCurrentCampaign('autosave', `Auto-Save — Turno ${nextState.turn}`, true);

    if (nextState.pendingBattle) {
      get().openPendingBattle();
      get().pushToast('Forças inimigas atacaram uma província romana!', 'warning');
      return;
    }

    if (nextState.outcome) {
      soundSystem.play(nextState.outcome.status === 'victory' ? 'victory' : 'defeat');
      set({ screen: 'endgame', activeModal: 'none' });
      return;
    }

    if (nextState.pendingEvent) {
      set({ activeModal: 'event' });
      return;
    }

    set({ activeModal: 'turn_report' });
  },

  diplomacyAction: (targetId, action) => {
    const { campaign } = get();
    if (!campaign) return;
    const res = performDiplomaticAction(campaign, targetId, action);
    soundSystem.play(res.accepted ? 'coin' : 'click');
    set({ campaign: res.state });
    get().pushToast(res.message, res.accepted ? 'success' : 'warning');
  },

  politicsAction: (action) => {
    const { campaign } = get();
    if (!campaign) return;
    const res = performPoliticalAction(campaign, action);
    if (res.ok) {
      soundSystem.play('coin');
      set({ campaign: res.state });
      get().pushToast(res.message, 'success');
    } else {
      get().pushToast(res.message, 'warning');
    }
  },

  chooseEventOption: (choiceId) => {
    const { campaign } = get();
    if (!campaign || !campaign.pendingEvent) return;
    soundSystem.play('click');
    const res = resolveEventChoice(campaign, campaign.pendingEvent, choiceId);
    set({ campaign: res.state, activeModal: res.state.lastTurnReport ? 'turn_report' : 'none' });
    get().pushToast(res.message, 'info');
  },

  startHistoricalBattle: (battleId, difficulty) => {
    const def = HISTORICAL_BATTLE_BY_ID[battleId];
    if (!def) return;
    const { settings } = get();
    const battle = createHistoricalBattleState(def, difficulty, settings.defaultBattleSpeed);
    const allPlayerIds = battle.units
      .filter((u) => u.side === 'player' && !u.isDestroyed && !u.isRetreated)
      .map((u) => u.id);
    soundSystem.play('horn');
    set((s) => ({
      battle,
      screen: 'battle',
      activeModal: 'none',
      selectedBattleUnitIds: allPlayerIds,
      lastBattleResult: null,
      activeHistoricalBattleId: def.id,
      activeHistoricalDifficulty: difficulty,
      battleInstanceSeq: s.battleInstanceSeq + 1,
      battleSnapshotVersion: 1,
    }));
  },

  replayHistoricalBattle: () => {
    const { activeHistoricalBattleId, activeHistoricalDifficulty, battle } = get();
    const id = activeHistoricalBattleId ?? battle?.historicalMeta?.id;
    const diff = battle?.historicalMeta?.difficulty ?? activeHistoricalDifficulty;
    if (!id) return;
    get().startHistoricalBattle(id, diff);
  },

  exitHistoricalBattleToCatalog: () => {
    soundSystem.play('click');
    set({
      screen: 'historical_battles',
      activeModal: 'none',
      battle: null,
      lastBattleResult: null,
      selectedBattleUnitIds: [],
    });
  },

  openPendingBattle: () => {
    const { campaign, settings } = get();
    if (!campaign || !campaign.pendingBattle) return;
    const battle = createBattleState(campaign, campaign.pendingBattle, settings.defaultBattleSpeed);
    const allPlayerIds = battle.units
      .filter((u) => u.side === 'player' && !u.isDestroyed && !u.isRetreated)
      .map((u) => u.id);
    soundSystem.play('horn');
    set((s) => ({
      battle,
      screen: 'battle',
      activeModal: 'none',
      selectedBattleUnitIds: allPlayerIds,
      lastBattleResult: null,
      battleInstanceSeq: s.battleInstanceSeq + 1,
      battleSnapshotVersion: 1,
    }));
  },

  bumpBattleSnapshot: () => {
    const { battle, activeModal, historicalProgress } = get();
    if (!battle) return;
    if (battle.phase === 'finished' && battle.result && activeModal !== 'battle_report') {
      soundSystem.play(battle.result.playerWon ? 'victory' : 'defeat');
      if (battle.historicalMeta) {
        const nextProgress = recordHistoricalBattleOutcome(
          historicalProgress,
          battle.historicalMeta.id,
          battle.historicalMeta.difficulty,
          battle.result,
        );
        void saveHistoricalProgress(nextProgress);
        set({
          historicalProgress: nextProgress,
          lastBattleResult: battle.result,
          activeModal: 'battle_report',
          battleSnapshotVersion: get().battleSnapshotVersion + 1,
        });
        return;
      }
      set({
        lastBattleResult: battle.result,
        activeModal: 'battle_report',
        battleSnapshotVersion: get().battleSnapshotVersion + 1,
      });
      return;
    }
    set((s) => ({ battleSnapshotVersion: s.battleSnapshotVersion + 1 }));
  },

  setSelectedBattleUnits: (selectedBattleUnitIds) => set({ selectedBattleUnitIds }),

  beginBattleCombat: () => {
    const { battle } = get();
    if (!battle) return;
    startBattleCombat(battle);
    soundSystem.play('horn');
    set((s) => ({ battleSnapshotVersion: s.battleSnapshotVersion + 1 }));
  },

  toggleBattlePause: () => {
    const { battle } = get();
    if (!battle || battle.phase !== 'active') return;
    battle.paused = !battle.paused;
    soundSystem.play('click');
    set((s) => ({ battleSnapshotVersion: s.battleSnapshotVersion + 1 }));
  },

  setBattleSpeed: (speed) => {
    const { battle } = get();
    if (!battle) return;
    battle.speedMultiplier = speed;
    soundSystem.play('click');
    set((s) => ({ battleSnapshotVersion: s.battleSnapshotVersion + 1 }));
  },

  repositionDeploymentUnit: (unitId, x, y) => {
    const { battle } = get();
    if (!battle) return;
    moveDeploymentUnit(battle, unitId, x, y);
    set((s) => ({ battleSnapshotVersion: s.battleSnapshotVersion + 1 }));
  },

  applyDeploymentPresetAction: (preset) => {
    const { battle } = get();
    if (!battle || battle.phase !== 'deployment') return;
    applyPlayerDeploymentPreset(battle, preset);
    soundSystem.play('click');
    set((s) => ({ battleSnapshotVersion: s.battleSnapshotVersion + 1 }));
  },

  selectBattleUnitsByArm: (arm) => {
    const { battle } = get();
    if (!battle) return;
    const ids = getUnitsByArm(battle, arm).map((u) => u.id);
    soundSystem.play('click');
    set({ selectedBattleUnitIds: ids });
  },

  applyOpeningDoctrineAction: (doctrine) => {
    const { battle } = get();
    if (!battle || battle.phase !== 'deployment') return;
    applyOpeningDoctrine(battle, doctrine);
    soundSystem.play(doctrine === 'custom' ? 'click' : 'horn');
    set((s) => ({ battleSnapshotVersion: s.battleSnapshotVersion + 1 }));
  },

  applyArmStrategyAction: (arm, strategy) => {
    const { battle } = get();
    if (!battle || battle.phase !== 'deployment') return;
    const affected =
      arm === 'infantry'
        ? applyInfantryStrategy(battle, strategy as InfantryStrategyId)
        : arm === 'cavalry'
          ? applyCavalryStrategy(battle, strategy as CavalryStrategyId)
          : applyRangedStrategy(battle, strategy as RangedStrategyId);
    soundSystem.play('click');
    set((s) => ({
      selectedBattleUnitIds: affected.length > 0 ? affected.map((u) => u.id) : s.selectedBattleUnitIds,
      battleSnapshotVersion: s.battleSnapshotVersion + 1,
    }));
  },

  planMoveWaypoint: (x, y, append = false) => {
    const { battle, selectedBattleUnitIds } = get();
    if (!battle || battle.phase !== 'deployment') return;
    const ids =
      selectedBattleUnitIds.length > 0
        ? selectedBattleUnitIds
        : getUnitsByArm(battle, 'all').map((u) => u.id);
    if (ids.length === 0) return;
    setUnitsManualPlanWaypoint(battle, ids, { x, y }, append);
    soundSystem.play('click');
    set((s) => ({ selectedBattleUnitIds: ids, battleSnapshotVersion: s.battleSnapshotVersion + 1 }));
  },

  planLineFormationMove: (startX, startY, endX, endY) => {
    const { battle, selectedBattleUnitIds } = get();
    if (!battle || battle.phase !== 'deployment') return;
    const ids =
      selectedBattleUnitIds.length > 0
        ? selectedBattleUnitIds
        : getUnitsByArm(battle, 'all').map((u) => u.id);
    if (ids.length === 0) return;
    setUnitsManualPlanLine(battle, ids, { x: startX, y: startY }, { x: endX, y: endY });
    soundSystem.play('click');
    set((s) => ({ selectedBattleUnitIds: ids, battleSnapshotVersion: s.battleSnapshotVersion + 1 }));
  },

  planAttackUnit: (targetId, append = false) => {
    const { battle, selectedBattleUnitIds } = get();
    if (!battle || battle.phase !== 'deployment') return;
    const ids =
      selectedBattleUnitIds.length > 0
        ? selectedBattleUnitIds
        : getUnitsByArm(battle, 'all').map((u) => u.id);
    if (ids.length === 0) return;
    setUnitsManualPlanAttack(battle, ids, targetId, append);
    soundSystem.play('click');
    set((s) => ({ selectedBattleUnitIds: ids, battleSnapshotVersion: s.battleSnapshotVersion + 1 }));
  },

  clearBattlePlanAction: (onlySelected = false) => {
    const { battle, selectedBattleUnitIds } = get();
    if (!battle || battle.phase !== 'deployment') return;
    clearBattlePlan(battle, onlySelected ? selectedBattleUnitIds : undefined);
    soundSystem.play('click');
    set((s) => ({ battleSnapshotVersion: s.battleSnapshotVersion + 1 }));
  },

  toggleFormationLock: () => {
    const { battle } = get();
    if (!battle) return;
    toggleBattleFormationLock(battle);
    soundSystem.play('click');
    set((s) => ({ battleSnapshotVersion: s.battleSnapshotVersion + 1 }));
  },

  changeSelectedFormation: (formation) => {
    const { battle, selectedBattleUnitIds } = get();
    if (!battle) return;
    const ids =
      selectedBattleUnitIds.length > 0
        ? selectedBattleUnitIds
        : battle.units.filter((u) => u.side === 'player' && !u.isDestroyed && !u.isRetreated).map((u) => u.id);
    setUnitsFormation(battle, ids, formation);
    soundSystem.play('click');
    set((s) => ({ battleSnapshotVersion: s.battleSnapshotVersion + 1 }));
  },

  commandMoveUnits: (x, y) => {
    const { battle, selectedBattleUnitIds } = get();
    if (!battle || battle.phase !== 'active') return;
    issueMoveOrder(battle, selectedBattleUnitIds, x, y);
    soundSystem.play('march');
    set((s) => ({ battleSnapshotVersion: s.battleSnapshotVersion + 1 }));
  },

  commandLineFormationMove: (startX, startY, endX, endY) => {
    const { battle, selectedBattleUnitIds } = get();
    if (!battle || (battle.phase !== 'active' && battle.phase !== 'deployment')) return;
    const ids =
      selectedBattleUnitIds.length > 0
        ? selectedBattleUnitIds
        : battle.units
            .filter((u) => u.side === 'player' && !u.isDestroyed && !u.isRetreated && !u.isRouting)
            .map((u) => u.id);
    if (ids.length === 0) return;
    issueLineMoveOrder(battle, ids, { x: startX, y: startY }, { x: endX, y: endY });
    soundSystem.play(battle.phase === 'active' ? 'march' : 'click');
    set((s) => ({ selectedBattleUnitIds: ids, battleSnapshotVersion: s.battleSnapshotVersion + 1 }));
  },

  focusBattleCamera: (worldX, worldY) => {
    battleCamSeq += 1;
    set({ battleCameraFocus: { x: worldX, y: worldY, seq: battleCamSeq } });
  },

  commandAttackUnit: (targetId, isCharge = false) => {
    const { battle, selectedBattleUnitIds } = get();
    if (!battle || battle.phase !== 'active') return;
    issueAttackOrder(battle, selectedBattleUnitIds, targetId, isCharge);
    soundSystem.play('clash');
    set((s) => ({ battleSnapshotVersion: s.battleSnapshotVersion + 1 }));
  },

  commandAttackNearest: () => {
    const { battle, selectedBattleUnitIds } = get();
    if (!battle) return;
    const ids =
      selectedBattleUnitIds.length > 0
        ? selectedBattleUnitIds
        : battle.units.filter((u) => u.side === 'player' && !u.isDestroyed && !u.isRetreated).map((u) => u.id);
    if (battle.phase === 'deployment') {
      setUnitsPlannedOrder(battle, ids, 'attack');
      soundSystem.play('click');
      set((s) => ({ selectedBattleUnitIds: ids, battleSnapshotVersion: s.battleSnapshotVersion + 1 }));
      return;
    }
    issueAttackNearestOrder(battle, ids);
    soundSystem.play('clash');
    set((s) => ({ battleSnapshotVersion: s.battleSnapshotVersion + 1 }));
  },

  commandDefendUnits: () => {
    const { battle, selectedBattleUnitIds } = get();
    if (!battle) return;
    const ids =
      selectedBattleUnitIds.length > 0
        ? selectedBattleUnitIds
        : battle.units.filter((u) => u.side === 'player' && !u.isDestroyed && !u.isRetreated).map((u) => u.id);
    if (battle.phase === 'deployment') {
      setUnitsPlannedOrder(battle, ids, 'defend');
    }
    issueDefendOrder(battle, ids);
    soundSystem.play('click');
    set((s) => ({ battleSnapshotVersion: s.battleSnapshotVersion + 1 }));
  },

  commandFlankUnits: () => {
    const { battle, selectedBattleUnitIds } = get();
    if (!battle) return;
    const ids =
      selectedBattleUnitIds.length > 0
        ? selectedBattleUnitIds
        : battle.units.filter((u) => u.side === 'player' && !u.isDestroyed && !u.isRetreated).map((u) => u.id);
    if (battle.phase === 'deployment') {
      setUnitsPlannedOrder(battle, ids, 'flank');
      soundSystem.play('click');
      set((s) => ({ selectedBattleUnitIds: ids, battleSnapshotVersion: s.battleSnapshotVersion + 1 }));
      return;
    }
    issueFlankOrder(battle, ids);
    soundSystem.play('march');
    set((s) => ({ battleSnapshotVersion: s.battleSnapshotVersion + 1 }));
  },

  commandChargeUnits: () => {
    const { battle, selectedBattleUnitIds } = get();
    if (!battle) return;
    const cavIds = battle.units
      .filter(
        (u) =>
          u.side === 'player' &&
          !u.isDestroyed &&
          !u.isRetreated &&
          isMountedOrBeastType(u.typeId),
      )
      .map((u) => u.id);
    const ids = cavIds.length > 0 ? cavIds : selectedBattleUnitIds;
    if (ids.length === 0) return;
    if (battle.phase === 'deployment') {
      setUnitsPlannedOrder(battle, ids, 'charge');
      soundSystem.play('click');
      set((s) => ({ selectedBattleUnitIds: ids, battleSnapshotVersion: s.battleSnapshotVersion + 1 }));
      return;
    }
    issueAttackNearestOrder(battle, ids);
    for (const u of battle.units) {
      if (ids.includes(u.id)) {
        u.formation = 'cunha';
        u.isCharging = true;
        u.order = 'charge';
        u.groupMoveSpeed = null;
      }
    }
    soundSystem.play('horn');
    set((s) => ({ selectedBattleUnitIds: ids, battleSnapshotVersion: s.battleSnapshotVersion + 1 }));
  },

  commandFireVolley: () => {
    const { battle, selectedBattleUnitIds } = get();
    if (!battle) return;
    const selectedRanged = battle.units
      .filter(
        (u) =>
          u.side === 'player' &&
          !u.isDestroyed &&
          !u.isRetreated &&
          u.range > 0 &&
          selectedBattleUnitIds.includes(u.id),
      )
      .map((u) => u.id);
    const allRanged = battle.units
      .filter((u) => u.side === 'player' && !u.isDestroyed && !u.isRetreated && u.range > 0)
      .map((u) => u.id);
    const ids = selectedRanged.length > 0 ? selectedRanged : allRanged;
    if (ids.length === 0) return;
    if (battle.phase === 'deployment') {
      setUnitsPlannedOrder(battle, ids, 'fire_volley');
      soundSystem.play('click');
      set((s) => ({ selectedBattleUnitIds: ids, battleSnapshotVersion: s.battleSnapshotVersion + 1 }));
      return;
    }
    issueAttackNearestOrder(battle, ids);
    for (const u of battle.units) {
      if (ids.includes(u.id) && u.attackCooldown > 0.35) {
        u.attackCooldown = Math.max(0, u.attackCooldown - 0.8);
      }
    }
    soundSystem.play('clash');
    set((s) => ({ selectedBattleUnitIds: ids, battleSnapshotVersion: s.battleSnapshotVersion + 1 }));
  },

  commandRetreatUnits: () => {
    const { battle, selectedBattleUnitIds } = get();
    if (!battle) return;
    const playerAlive = battle.units.filter(
      (u) => u.side === 'player' && !u.isDestroyed && !u.isRetreated && u.order !== 'retreat',
    );
    const selectedActiveCount = playerAlive.filter((u) => selectedBattleUnitIds.includes(u.id)).length;
    if (selectedBattleUnitIds.length === 0 || selectedActiveCount >= playerAlive.length) {
      const res = finishBattle(battle, 'enemy');
      soundSystem.play('defeat');
      if (battle.historicalMeta) {
        const nextProgress = recordHistoricalBattleOutcome(
          get().historicalProgress,
          battle.historicalMeta.id,
          battle.historicalMeta.difficulty,
          res,
        );
        void saveHistoricalProgress(nextProgress);
        set({
          historicalProgress: nextProgress,
          lastBattleResult: res,
          activeModal: 'battle_report',
          battleSnapshotVersion: get().battleSnapshotVersion + 1,
        });
        return;
      }
      set({
        lastBattleResult: res,
        activeModal: 'battle_report',
        battleSnapshotVersion: get().battleSnapshotVersion + 1,
      });
      return;
    }
    issueRetreatOrder(battle, selectedBattleUnitIds);
    soundSystem.play('click');
    set((s) => ({ battleSnapshotVersion: s.battleSnapshotVersion + 1 }));
  },

  triggerUnitAbility: (abilityId) => {
    const { battle, selectedBattleUnitIds } = get();
    if (!battle || battle.phase !== 'active') return;
    const ids =
      selectedBattleUnitIds.length > 0
        ? selectedBattleUnitIds
        : battle.units
            .filter((u) => u.side === 'player' && !u.isDestroyed && !u.isRetreated && !u.isRouting)
            .map((u) => u.id);
    const res = activateUnitAbility(battle, ids, abilityId, 'player');
    if (res.activatedCount > 0) {
      soundSystem.play(abilityId === 'grito_guerra' || abilityId === 'investida_trovao' ? 'horn' : 'clash');
      set((s) => ({ battleSnapshotVersion: s.battleSnapshotVersion + 1 }));
    } else if (res.message) {
      get().pushToast(res.message, 'warning');
    }
  },

  triggerCommanderHorn: () => {
    const { battle } = get();
    if (!battle || battle.phase !== 'active') return;
    const ok = activateCommanderHorn(battle, 'player');
    if (ok) {
      soundSystem.play('horn');
      set((s) => ({ battleSnapshotVersion: s.battleSnapshotVersion + 1 }));
    }
  },

  concludeBattleAndReturn: () => {
    const { campaign, lastBattleResult, battle } = get();
    if (lastBattleResult?.historicalBattleId || battle?.historicalMeta) {
      set({
        screen: 'historical_battles',
        activeModal: 'none',
        battle: null,
        lastBattleResult: null,
        selectedBattleUnitIds: [],
      });
      return;
    }
    if (!campaign || !lastBattleResult) {
      set({ screen: 'campaign', activeModal: 'none', battle: null });
      return;
    }
    const updatedCampaign = applyBattleOutcome(campaign, lastBattleResult);
    const nextScreen: ScreenId = updatedCampaign.outcome ? 'endgame' : 'campaign';
    const nextArmy = Object.values(updatedCampaign.armies).find((a) => a.factionId === 'rome');

    set({
      campaign: updatedCampaign,
      screen: nextScreen,
      activeModal: updatedCampaign.outcome ? 'none' : updatedCampaign.pendingEvent ? 'event' : 'none',
      selectedTerritoryId: lastBattleResult.territoryId,
      selectedArmyId: nextArmy?.id ?? null,
      battle: null,
      lastBattleResult: null,
      selectedBattleUnitIds: [],
    });

    void get().saveCurrentCampaign(
      'autosave',
      `Auto-Save — Turno ${updatedCampaign.turn}`,
      true,
    );
  },
}));
