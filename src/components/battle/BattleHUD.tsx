import { useEffect, useState } from 'react';
import {
  ArcherIcon,
  FlankIcon,
  FlagIcon,
  FlameIcon,
  GladiusIcon,
  HornIcon,
  PauseIcon,
  PlayIcon,
  ScutumIcon,
  UnitIcon,
} from '@/components/icons/RomanIcons';
import { BattleMinimap } from './BattleMinimap';
import { isMountedOrBeastType } from '@/battle/armyDeployment';
import { getUnitsByArm } from '@/battle/battlePlan';
import {
  BATTLE_ABILITY_DEFS,
  UNIT_ABILITY_ORDER,
  getUnitAbilities,
  getUnitAbilityCooldown,
} from '@/battle/battleAbilities';
import { FACTION_BY_ID, FORMATION_DEFS } from '@/core/dataRegistry';
import { ptBR } from '@/localization/pt-BR';
import { useGameStore } from '@/store/gameStore';
import type {
  BattleAbilityId,
  BattleArmGroup,
  CavalryStrategyId,
  DeploymentPresetId,
  InfantryStrategyId,
  OpeningDoctrineId,
  RangedStrategyId,
} from '@/core/types';

const SPEEDS: Array<0.5 | 1 | 2 | 3> = [0.5, 1, 2, 3];
const PRESETS: DeploymentPresetId[] = ['acies', 'triplex_acies', 'falange_cerrada', 'meia_lua'];
const DOCTRINES: Exclude<OpeningDoctrineId, 'custom'>[] = [
  'martelo_bigorna',
  'pinca_canas',
  'defesa_terreno',
  'assalto_geral',
];
const INFANTRY_STRATEGIES: InfantryStrategyId[] = [
  'avancar_linha',
  'sustentar_posicao',
  'choque_concentrado',
  'reserva_tatica',
];
const CAVALRY_STRATEGIES: CavalryStrategyId[] = [
  'flanquear_norte',
  'flanquear_sul',
  'pinca_alas',
  'proteger_flancos',
  'carga_frontal',
];
const RANGED_STRATEGIES: RangedStrategyId[] = [
  'apoio_linha',
  'focar_prioritarios',
  'escaramuca_segura',
];

export function BattleHUD() {
  const battle = useGameStore((s) => s.battle);
  useGameStore((s) => s.battleSnapshotVersion);
  const selectedIds = useGameStore((s) => s.selectedBattleUnitIds);
  const setSelectedBattleUnits = useGameStore((s) => s.setSelectedBattleUnits);
  const beginBattleCombat = useGameStore((s) => s.beginBattleCombat);
  const toggleBattlePause = useGameStore((s) => s.toggleBattlePause);
  const setBattleSpeed = useGameStore((s) => s.setBattleSpeed);
  const applyDeploymentPresetAction = useGameStore((s) => s.applyDeploymentPresetAction);
  const selectBattleUnitsByArm = useGameStore((s) => s.selectBattleUnitsByArm);
  const applyOpeningDoctrineAction = useGameStore((s) => s.applyOpeningDoctrineAction);
  const applyArmStrategyAction = useGameStore((s) => s.applyArmStrategyAction);
  const clearBattlePlanAction = useGameStore((s) => s.clearBattlePlanAction);
  const toggleFormationLock = useGameStore((s) => s.toggleFormationLock);
  const changeSelectedFormation = useGameStore((s) => s.changeSelectedFormation);
  const commandAttackNearest = useGameStore((s) => s.commandAttackNearest);
  const commandDefendUnits = useGameStore((s) => s.commandDefendUnits);
  const commandFlankUnits = useGameStore((s) => s.commandFlankUnits);
  const commandChargeUnits = useGameStore((s) => s.commandChargeUnits);
  const commandFireVolley = useGameStore((s) => s.commandFireVolley);
  const commandRetreatUnits = useGameStore((s) => s.commandRetreatUnits);
  const triggerUnitAbility = useGameStore((s) => s.triggerUnitAbility);
  const triggerCommanderHorn = useGameStore((s) => s.triggerCommanderHorn);
  const exitHistoricalBattleToCatalog = useGameStore((s) => s.exitHistoricalBattleToCatalog);

  const [showCombatTip, setShowCombatTip] = useState(true);
  const [focusedArm, setFocusedArm] = useState<'infantry' | 'cavalry' | 'ranged'>('infantry');
  const [showArmBar, setShowArmBar] = useState(true);

  useEffect(() => {
    if (battle?.phase !== 'active') {
      setShowCombatTip(true);
      return;
    }
    const timer = window.setTimeout(() => setShowCombatTip(false), 4500);
    return () => window.clearTimeout(timer);
  }, [battle?.phase]);

  if (!battle) return null;

  const playerUnits = battle.units.filter((u) => u.side === 'player');
  const enemyUnits = battle.units.filter((u) => u.side === 'enemy');
  const enemyFaction = enemyUnits[0] ? FACTION_BY_ID[enemyUnits[0].factionId] : FACTION_BY_ID.carthage;

  const playerTotal = Math.round(playerUnits.reduce((s, u) => s + u.soldiers, 0));
  const enemyTotal = Math.round(enemyUnits.reduce((s, u) => s + u.soldiers, 0));
  const sum = Math.max(1, playerTotal + enemyTotal);
  const playerShare = (playerTotal / sum) * 100;

  const activePlayerUnits = playerUnits.filter((u) => !u.isDestroyed && !u.isRetreated && !u.isRouting);
  const selectedUnits = activePlayerUnits.filter((u) => selectedIds.includes(u.id));
  const abilityPool = selectedUnits.length > 0 ? selectedUnits : activePlayerUnits;

  const infCount = getUnitsByArm(battle, 'infantry').length;
  const cavCount = getUnitsByArm(battle, 'cavalry').length;
  const rangedCount = getUnitsByArm(battle, 'ranged').length;
  const hasAnyPlan = activePlayerUnits.some((u) => u.battlePlan != null);

  const hasAliveRanged = activePlayerUnits.some((u) => u.range > 0);
  const hasAliveCavalry = activePlayerUnits.some((u) => isMountedOrBeastType(u.typeId));
  const hornCd = Math.ceil(battle.playerHornCooldown ?? 0);

  const availableAbilities: BattleAbilityId[] = UNIT_ABILITY_ORDER.filter((abId) =>
    abilityPool.some((u) => getUnitAbilities(u).includes(abId)),
  );

  const handleUnitCardClick = (unitId: string, shiftKey: boolean) => {
    if (shiftKey) {
      const next = selectedIds.includes(unitId)
        ? selectedIds.filter((id) => id !== unitId)
        : [...selectedIds, unitId];
      setSelectedBattleUnits(next);
    } else {
      setSelectedBattleUnits([unitId]);
    }
  };

  const handleArmSelect = (arm: BattleArmGroup) => {
    selectBattleUnitsByArm(arm);
    if (arm !== 'all') {
      setFocusedArm(arm);
    }
  };

  const activeArmCount =
    focusedArm === 'infantry' ? infCount : focusedArm === 'cavalry' ? cavCount : rangedCount;

  return (
    <>
      {/* Barra Superior de Batalha */}
      <header
        data-testid="battle-top-bar"
        className="fixed top-0 left-0 right-0 z-30 h-16 px-4 surface-warroom border-b-2 border-bronze-600 flex items-center justify-between gap-4"
      >
        <div className="leading-tight shrink-0">
          <div className="font-display text-sm font-bold text-gold-300">
            {battle.historicalMeta
              ? `${battle.historicalMeta.title} (${battle.historicalMeta.yearLabel})`
              : `Batalha de ${battle.territoryName}`}
          </div>
          <div className="text-xs text-marble-300">
            {battle.phase === 'deployment' ? ptBR.battle.preBattle : ptBR.battle.activeCombat} •{' '}
            {battle.historicalMeta ? `${battle.historicalMeta.location} • ` : ''}
            {ptBR.terrains[battle.terrain]} (
            {battle.environmentTheme
              ? ptBR.battle.environments[battle.environmentTheme]
              : ptBR.battle.biomes[battle.biome ?? 'mediterranean']}
            ) • {ptBR.battle.weather}: {ptBR.battle.weathers[battle.weather]}
          </div>
        </div>

        {/* Equilíbrio de Forças com cor REAL da facção inimiga */}
        <div className="flex-1 max-w-md flex flex-col gap-1">
          <div className="flex justify-between text-xs font-display font-bold">
            <span className="text-ivory-100">Roma: {playerTotal}</span>
            <span className="text-gold-300">{Math.round(battle.elapsedTime)}s</span>
            <span style={{ color: enemyFaction.secondaryColor }}>
              {enemyFaction.shortName}: {enemyTotal}
            </span>
          </div>
          <div
            className="h-2.5 w-full border border-bronze-500 rounded-sm overflow-hidden flex"
            style={{ backgroundColor: enemyFaction.color }}
          >
            <div
              className="h-full bg-imperial-600 transition-all duration-200"
              style={{ width: `${playerShare}%` }}
            />
          </div>
        </div>

        {/* Controles de Tempo */}
        <div className="flex items-center gap-2 shrink-0">
          {battle.historicalMeta && (
            <button
              type="button"
              data-testid="btn-exit-historical-battle"
              onClick={exitHistoricalBattleToCatalog}
              className="btn-bronze px-3 py-2 text-[11px] font-bold uppercase rounded-sm"
            >
              {ptBR.historical.exitToCatalog}
            </button>
          )}
          {battle.phase === 'deployment' ? (
            <button
              type="button"
              data-testid="btn-start-battle"
              onClick={beginBattleCombat}
              className="btn-imperial px-5 py-2 text-xs font-bold uppercase rounded-sm flex items-center gap-2"
            >
              <PlayIcon size={15} />
              {ptBR.battle.startBattle}
            </button>
          ) : (
            <>
              <button
                type="button"
                data-testid="btn-battle-pause"
                onClick={toggleBattlePause}
                className="btn-bronze px-3 py-2 text-xs font-bold uppercase rounded-sm flex items-center gap-1.5"
              >
                {battle.paused ? <PlayIcon size={14} /> : <PauseIcon size={14} />}
                {battle.paused ? ptBR.battle.resume : ptBR.battle.pause}
              </button>
              <div className="flex items-center gap-1 bg-warroom-900 border border-bronze-700 rounded-sm p-1">
                {SPEEDS.map((sp) => (
                  <button
                    key={sp}
                    type="button"
                    data-testid={`btn-battle-speed-${sp}`}
                    onClick={() => setBattleSpeed(sp)}
                    className={`px-2 py-1 text-[11px] font-display font-bold rounded-sm ${
                      battle.speedMultiplier === sp
                        ? 'bg-imperial-700 text-gold-300'
                        : 'text-marble-300 hover:text-ivory-100'
                    }`}
                  >
                    {sp}x
                  </button>
                ))}
              </div>
            </>
          )}
        </div>
      </header>

      {/* Minimapa Tático Interativo */}
      <BattleMinimap />

      {/* Conselho de Guerra Pré-Batalha: Disposição, Doutrinas e Estratégias por Arma */}
      {battle.phase === 'deployment' && (
        <div
          data-testid="battle-war-plan-panel"
          className="fixed top-[68px] left-1/2 -translate-x-1/2 z-20 flex flex-col items-center gap-1 w-max max-w-[calc(100vw-464px)]"
        >
          {/* Linha 1: Disposição + Doutrina de Abertura + Toggle/Limpar */}
          <div className="surface-warroom border border-bronze-500 rounded-sm px-2 py-1 flex items-center gap-1 flex-wrap justify-center shadow-lg">
            <span className="font-display text-[9.5px] xl:text-[10px] uppercase text-gold-400 mr-0.5">
              {ptBR.battle.presetsTitle}:
            </span>
            {PRESETS.map((presetId) => {
              const active = battle.deploymentPreset === presetId;
              return (
                <button
                  key={presetId}
                  type="button"
                  data-testid={`btn-preset-${presetId}`}
                  onClick={() => applyDeploymentPresetAction(presetId)}
                  className={`px-1.5 xl:px-2 py-0.5 text-[9.5px] xl:text-[10px] font-display font-semibold uppercase rounded-sm border transition ${
                    active
                      ? 'bg-imperial-800 text-gold-300 border-gold-400 shadow-sm'
                      : 'btn-bronze'
                  }`}
                >
                  {ptBR.battle.presets[presetId]}
                </button>
              );
            })}

            <span className="w-px h-4 bg-bronze-700 mx-1 hidden lg:inline-block" />

            <span className="font-display text-[9.5px] xl:text-[10px] uppercase text-gold-400 mr-0.5">
              {ptBR.battle.doctrinesTitle}:
            </span>
            {DOCTRINES.map((docId) => {
              const active = battle.openingDoctrine === docId;
              return (
                <button
                  key={docId}
                  type="button"
                  data-testid={`btn-doctrine-${docId}`}
                  onClick={() => applyOpeningDoctrineAction(docId)}
                  className={`px-1.5 xl:px-2 py-0.5 text-[9.5px] xl:text-[10px] font-display font-semibold uppercase rounded-sm border transition ${
                    active
                      ? 'bg-imperial-800 text-gold-200 border-gold-300 shadow-sm'
                      : 'btn-bronze'
                  }`}
                >
                  {ptBR.battle.doctrines[docId]}
                </button>
              );
            })}

            <span className="w-px h-4 bg-bronze-700 mx-0.5 hidden lg:inline-block" />

            <button
              type="button"
              data-testid="btn-toggle-arm-strategies"
              onClick={() => setShowArmBar((v) => !v)}
              className={`px-1.5 xl:px-2 py-0.5 text-[9.5px] xl:text-[10px] font-display uppercase rounded-sm border transition ${
                showArmBar
                  ? 'bg-warroom-800 text-gold-300 border-gold-500/70'
                  : 'btn-bronze opacity-85'
              }`}
            >
              {ptBR.battle.armStrategiesToggle}
            </button>
            <button
              type="button"
              data-testid="btn-clear-battle-plan"
              disabled={!hasAnyPlan}
              onClick={() => clearBattlePlanAction(false)}
              className={`px-1.5 xl:px-2 py-0.5 text-[9.5px] xl:text-[10px] font-display uppercase rounded-sm border transition ${
                hasAnyPlan ? 'btn-bronze hover:bg-imperial-900' : 'btn-bronze opacity-45'
              }`}
            >
              {ptBR.battle.clearPlan}
            </button>
          </div>

          {/* Linha 2: Estratégias por Arma (Infantaria / Cavalaria / Atiradores) */}
          {showArmBar && (
            <div className="surface-warroom border border-bronze-600/90 rounded-sm px-2 py-1 flex items-center gap-1 flex-wrap justify-center shadow-md">
              <button
                type="button"
                data-testid="btn-select-arm-all"
                onClick={() => handleArmSelect('all')}
                className="btn-bronze px-1.5 xl:px-2 py-0.5 text-[9.5px] xl:text-[10px] font-display uppercase rounded-sm"
              >
                {ptBR.battle.arms.all} ({activePlayerUnits.length})
              </button>
              {(
                [
                  { id: 'infantry', count: infCount },
                  { id: 'cavalry', count: cavCount },
                  { id: 'ranged', count: rangedCount },
                ] as const
              ).map(({ id, count }) => {
                const isFocused = focusedArm === id;
                return (
                  <button
                    key={id}
                    type="button"
                    data-testid={`btn-select-arm-${id}`}
                    onClick={() => handleArmSelect(id)}
                    className={`px-1.5 xl:px-2 py-0.5 text-[9.5px] xl:text-[10px] font-display font-semibold uppercase rounded-sm border transition ${
                      isFocused
                        ? 'bg-imperial-900 text-gold-300 border-gold-400'
                        : 'btn-bronze'
                    }`}
                  >
                    {ptBR.battle.arms[id]} ({count})
                  </button>
                );
              })}

              <span className="w-px h-4 bg-bronze-700 mx-1" />

              {activeArmCount === 0 ? (
                <span className="text-[10px] text-marble-400 px-1">
                  {ptBR.battle.noArmUnits}
                </span>
              ) : focusedArm === 'infantry' ? (
                INFANTRY_STRATEGIES.map((stratId) => {
                  const active = battle.armStrategies?.infantry === stratId;
                  return (
                    <button
                      key={stratId}
                      type="button"
                      data-testid={`btn-arm-strategy-infantry-${stratId}`}
                      onClick={() => applyArmStrategyAction('infantry', stratId)}
                      className={`px-1.5 xl:px-2 py-0.5 text-[9.5px] xl:text-[10px] font-semibold uppercase rounded-sm border transition ${
                        active
                          ? 'bg-imperial-800 text-gold-200 border-gold-300'
                          : 'bg-warroom-900 text-marble-200 border-bronze-600 hover:border-gold-400'
                      }`}
                    >
                      {ptBR.battle.infantryStrategies[stratId]}
                    </button>
                  );
                })
              ) : focusedArm === 'cavalry' ? (
                CAVALRY_STRATEGIES.map((stratId) => {
                  const active = battle.armStrategies?.cavalry === stratId;
                  return (
                    <button
                      key={stratId}
                      type="button"
                      data-testid={`btn-arm-strategy-cavalry-${stratId}`}
                      onClick={() => applyArmStrategyAction('cavalry', stratId)}
                      className={`px-1.5 xl:px-2 py-0.5 text-[9.5px] xl:text-[10px] font-semibold uppercase rounded-sm border transition ${
                        active
                          ? 'bg-imperial-800 text-gold-200 border-gold-300'
                          : 'bg-warroom-900 text-marble-200 border-bronze-600 hover:border-gold-400'
                      }`}
                    >
                      {ptBR.battle.cavalryStrategies[stratId]}
                    </button>
                  );
                })
              ) : (
                RANGED_STRATEGIES.map((stratId) => {
                  const active = battle.armStrategies?.ranged === stratId;
                  return (
                    <button
                      key={stratId}
                      type="button"
                      data-testid={`btn-arm-strategy-ranged-${stratId}`}
                      onClick={() => applyArmStrategyAction('ranged', stratId)}
                      className={`px-1.5 xl:px-2 py-0.5 text-[9.5px] xl:text-[10px] font-semibold uppercase rounded-sm border transition ${
                        active
                          ? 'bg-imperial-800 text-gold-200 border-gold-300'
                          : 'bg-warroom-900 text-marble-200 border-bronze-600 hover:border-gold-400'
                      }`}
                    >
                      {ptBR.battle.rangedStrategies[stratId]}
                    </button>
                  );
                })
              )}
            </div>
          )}

          <div className="px-2.5 py-0.5 bg-warroom-950/80 border border-bronze-700/70 rounded-sm text-[10px] xl:text-[10.5px] text-marble-200 pointer-events-none text-center">
            {ptBR.battle.deploymentTip}
          </div>
        </div>
      )}

      {battle.phase === 'active' && showCombatTip && (
        <div className="fixed top-[74px] left-1/2 -translate-x-1/2 z-20 px-4 py-1 bg-warroom-950/80 border border-bronze-700/70 rounded-sm text-xs text-marble-200 pointer-events-none transition-opacity duration-300 max-w-[calc(100vw-410px)] text-center">
          {ptBR.battle.combatTip}
        </div>
      )}

      {/* Painel Inferior de Unidades, 10 Formações, Ordens e Habilidades Ativas */}
      <footer
        data-testid="battle-bottom-bar"
        className="fixed bottom-0 left-0 right-0 z-30 surface-warroom border-t-2 border-bronze-600 px-3 py-1.5 flex flex-col gap-1"
      >
        <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-1">
          {/* Formações (10) */}
          <div className="flex items-center gap-1 flex-wrap">
            <span className="font-display text-[9.5px] uppercase text-gold-400 mr-0.5">
              {ptBR.battle.formationsTitle}:
            </span>
            {FORMATION_DEFS.map((f) => {
              const firstSelected = playerUnits.find((u) => selectedIds.includes(u.id));
              const isActive = firstSelected?.formation === f.id;
              return (
                <button
                  key={f.id}
                  type="button"
                  data-testid={`btn-formation-${f.id}`}
                  onClick={() => changeSelectedFormation(f.id)}
                  className={`px-1.5 xl:px-2 py-0.5 text-[9.5px] xl:text-[10px] font-semibold uppercase rounded-sm border transition ${
                    isActive
                      ? 'bg-imperial-800 text-gold-300 border-gold-400'
                      : 'btn-bronze'
                  }`}
                  title={f.description}
                >
                  {f.name}
                </button>
              );
            })}
          </div>

          {/* Ordens Táticas + Manter Linha */}
          <div className="flex items-center gap-1 xl:gap-1.5 flex-wrap">
            <button
              type="button"
              data-testid="btn-toggle-formation-lock"
              onClick={toggleFormationLock}
              className={`px-2 py-0.5 text-[9.5px] xl:text-[10px] font-bold uppercase rounded-sm border transition flex items-center gap-1 ${
                battle.formationLock
                  ? 'bg-imperial-800 text-gold-300 border-gold-400'
                  : 'btn-bronze opacity-75'
              }`}
              title={ptBR.battle.formationLockTip}
            >
              <ScutumIcon size={11} />
              {ptBR.battle.formationLockOn} (G)
            </button>
            <button
              type="button"
              data-testid="btn-order-select-all"
              onClick={() =>
                setSelectedBattleUnits(
                  playerUnits.filter((u) => !u.isDestroyed && !u.isRetreated).map((u) => u.id),
                )
              }
              className="btn-bronze px-2 py-0.5 text-[9.5px] xl:text-[10px] uppercase rounded-sm"
            >
              {ptBR.battle.selectAll}
            </button>
            <button
              type="button"
              data-testid="btn-order-attack"
              onClick={commandAttackNearest}
              className="btn-imperial px-2 py-0.5 text-[9.5px] xl:text-[10px] font-bold uppercase rounded-sm flex items-center gap-1"
            >
              <GladiusIcon size={11} />
              {ptBR.battle.orders.attackNearest}
            </button>
            <button
              type="button"
              data-testid="btn-order-defend"
              onClick={commandDefendUnits}
              className="btn-bronze px-2 py-0.5 text-[9.5px] xl:text-[10px] uppercase rounded-sm flex items-center gap-1"
            >
              <ScutumIcon size={11} />
              {ptBR.battle.orders.defend}
            </button>
            <button
              type="button"
              data-testid="btn-order-flank"
              onClick={commandFlankUnits}
              className="btn-bronze px-2 py-0.5 text-[9.5px] xl:text-[10px] uppercase rounded-sm flex items-center gap-1"
            >
              <FlankIcon size={11} />
              {ptBR.battle.orders.flank}
            </button>
            <button
              type="button"
              data-testid="btn-order-charge"
              onClick={commandChargeUnits}
              disabled={!hasAliveCavalry}
              className={`px-2 py-0.5 text-[9.5px] xl:text-[10px] font-bold uppercase rounded-sm transition ${
                hasAliveCavalry
                  ? 'btn-bronze border-gold-400/80 text-gold-300 hover:bg-imperial-800'
                  : 'btn-bronze opacity-45'
              }`}
              title={hasAliveCavalry ? 'Lançar carga de cavalaria' : 'Sem cavalaria ativa'}
            >
              {ptBR.battle.orders.charge}
            </button>
            <button
              type="button"
              data-testid="btn-order-fire-arrows"
              onClick={commandFireVolley}
              disabled={!hasAliveRanged}
              className="btn-bronze px-2 py-0.5 text-[9.5px] xl:text-[10px] uppercase rounded-sm flex items-center gap-1"
            >
              <ArcherIcon size={11} />
              {ptBR.battle.orders.fireArrows}
            </button>
            <button
              type="button"
              data-testid="btn-order-retreat"
              onClick={commandRetreatUnits}
              className="btn-bronze px-2 py-0.5 text-[9.5px] xl:text-[10px] uppercase rounded-sm flex items-center gap-1 hover:bg-imperial-800"
            >
              <FlagIcon size={11} />
              {ptBR.battle.orders.retreat}
            </button>
          </div>
        </div>

        {/* Faixa de Habilidades Táticas Ativas durante o Combate */}
        {battle.phase === 'active' && (
          <div className="flex items-center gap-1.5 flex-wrap border-t border-bronze-800/70 pt-1">
            <span className="font-display text-[9.5px] uppercase text-gold-400 mr-0.5">
              {ptBR.battle.abilitiesTitle}:
            </span>
            <button
              type="button"
              data-testid="btn-ability-tocar_cornu"
              disabled={hornCd > 0}
              onClick={triggerCommanderHorn}
              title={BATTLE_ABILITY_DEFS.tocar_cornu.description}
              className={`px-2 py-0.5 text-[9.5px] xl:text-[10px] font-bold uppercase rounded-sm border transition flex items-center gap-1 ${
                hornCd > 0
                  ? 'btn-bronze opacity-50'
                  : 'bg-imperial-900 text-gold-300 border-gold-400 hover:bg-imperial-800'
              }`}
            >
              <HornIcon size={11} />
              {hornCd > 0 ? `Cornu (${hornCd}s)` : ptBR.battle.hornReady}
            </button>
            {availableAbilities.map((abId) => {
              const def = BATTLE_ABILITY_DEFS[abId];
              const eligible = abilityPool.filter((u) => getUnitAbilities(u).includes(abId));
              const readyCount = eligible.filter((u) => getUnitAbilityCooldown(u, abId) <= 0).length;
              const minCd = Math.ceil(
                Math.min(...eligible.map((u) => getUnitAbilityCooldown(u, abId))),
              );
              const activeRemaining = eligible.reduce((max, u) => {
                const hit = u.activeAbilities?.find((a) => a.id === abId);
                return hit ? Math.max(max, Math.ceil(hit.remaining)) : max;
              }, 0);
              const isActive = activeRemaining > 0;
              return (
                <button
                  key={abId}
                  type="button"
                  data-testid={`btn-ability-${abId}`}
                  disabled={readyCount === 0}
                  onClick={() => triggerUnitAbility(abId)}
                  title={def.description}
                  className={`px-2 py-0.5 text-[9.5px] xl:text-[10px] font-semibold uppercase rounded-sm border transition flex items-center gap-1 ${
                    isActive
                      ? 'bg-imperial-800 text-gold-200 border-gold-300 animate-pulse'
                      : readyCount === 0
                        ? 'btn-bronze opacity-50'
                        : 'btn-bronze border-gold-500/70 text-ivory-100 hover:bg-imperial-800'
                  }`}
                >
                  {abId === 'flechas_incendiarias' && <FlameIcon size={11} />}
                  <span>
                    {def.shortName} ({def.hotkey})
                    {isActive
                      ? ` • ${activeRemaining}s`
                      : readyCount === 0 && Number.isFinite(minCd) && minCd > 0
                        ? ` (${minCd}s)`
                        : ''}
                  </span>
                </button>
              );
            })}
          </div>
        )}

        {/* Cartões das Unidades Romanas (Shift+Clique para seleção múltipla) */}
        <div className="flex items-center gap-2 overflow-x-auto roman-scroll pb-0.5">
          {playerUnits.map((u) => {
            const selected = selectedIds.includes(u.id);
            const hpPct = u.initialSoldiers > 0 ? Math.max(0, (u.soldiers / u.initialSoldiers) * 100) : 0;
            const moralePct = u.maxMorale > 0 ? Math.max(0, (u.morale / u.maxMorale) * 100) : 0;
            const inactive = u.isDestroyed || u.isRetreated;
            const activeBadge =
              battle.phase === 'deployment'
                ? u.battlePlan?.label ?? null
                : u.activeAbilities && u.activeAbilities[0]
                  ? BATTLE_ABILITY_DEFS[u.activeAbilities[0].id]?.shortName
                  : null;
            return (
              <button
                key={u.id}
                type="button"
                data-testid={`battle-unit-card-${u.id}`}
                disabled={inactive}
                onClick={(e) => handleUnitCardClick(u.id, e.shiftKey)}
                className={`min-w-[140px] xl:min-w-[152px] px-2.5 py-1 rounded-sm border text-left transition shrink-0 ${
                  inactive
                    ? 'bg-warroom-950/60 border-bronze-900 opacity-55'
                    : selected
                      ? 'bg-imperial-900 border-gold-400 text-ivory-100 shadow-lg'
                      : 'bg-warroom-900 border-bronze-700 text-marble-200 hover:border-gold-400'
                }`}
              >
                <div className="flex items-center justify-between gap-1 text-[11px] font-display font-bold">
                  <span className="flex items-center gap-1 truncate">
                    <UnitIcon typeId={u.typeId} size={13} />
                    {u.name}
                  </span>
                  <span>{Math.round(u.soldiers)}</span>
                </div>
                <div className="h-1.5 w-full bg-warroom-950 mt-0.5 rounded-xs overflow-hidden">
                  <div className="h-full bg-imperial-500" style={{ width: `${hpPct}%` }} />
                </div>
                <div className="h-1 w-full bg-warroom-950 mt-0.5 rounded-xs overflow-hidden">
                  <div
                    className={`h-full ${u.isRouting ? 'bg-marble-400' : 'bg-gold-400'}`}
                    style={{ width: `${moralePct}%` }}
                  />
                </div>
                <div className="text-[10px] text-marble-400 flex justify-between items-center gap-1 mt-0.5">
                  <span className="truncate">
                    {FORMATION_DEFS.find((f) => f.id === u.formation)?.name}
                    {activeBadge && !inactive && !u.isRouting && (
                      <span className="ml-1 text-gold-300 font-semibold">• {activeBadge}</span>
                    )}
                  </span>
                  <span className="shrink-0">
                    {u.isDestroyed
                      ? ptBR.battle.destroyed
                      : u.isRetreated
                        ? ptBR.battle.retreated
                        : u.isRouting
                          ? ptBR.battle.routing
                          : u.order === 'retreat'
                            ? ptBR.battle.retreating
                            : `${ptBR.battle.fatigue} ${Math.round(u.fatigue)}%`}
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      </footer>
    </>
  );
}
