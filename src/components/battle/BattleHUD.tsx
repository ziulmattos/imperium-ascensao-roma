import { useEffect, useState } from 'react';
import {
  ArcherIcon,
  FlankIcon,
  FlagIcon,
  GladiusIcon,
  PauseIcon,
  PlayIcon,
  ScutumIcon,
  UnitIcon,
} from '@/components/icons/RomanIcons';
import { FACTION_BY_ID, FORMATION_DEFS } from '@/core/dataRegistry';
import { ptBR } from '@/localization/pt-BR';
import { useGameStore } from '@/store/gameStore';

const SPEEDS: Array<0.5 | 1 | 2 | 3> = [0.5, 1, 2, 3];

export function BattleHUD() {
  const battle = useGameStore((s) => s.battle);
  useGameStore((s) => s.battleSnapshotVersion);
  const selectedIds = useGameStore((s) => s.selectedBattleUnitIds);
  const setSelectedBattleUnits = useGameStore((s) => s.setSelectedBattleUnits);
  const beginBattleCombat = useGameStore((s) => s.beginBattleCombat);
  const toggleBattlePause = useGameStore((s) => s.toggleBattlePause);
  const setBattleSpeed = useGameStore((s) => s.setBattleSpeed);
  const changeSelectedFormation = useGameStore((s) => s.changeSelectedFormation);
  const commandAttackNearest = useGameStore((s) => s.commandAttackNearest);
  const commandDefendUnits = useGameStore((s) => s.commandDefendUnits);
  const commandFlankUnits = useGameStore((s) => s.commandFlankUnits);
  const commandChargeUnits = useGameStore((s) => s.commandChargeUnits);
  const commandFireVolley = useGameStore((s) => s.commandFireVolley);
  const commandRetreatUnits = useGameStore((s) => s.commandRetreatUnits);

  const [showCombatTip, setShowCombatTip] = useState(true);

  useEffect(() => {
    if (battle?.phase !== 'active') {
      setShowCombatTip(true);
      return;
    }
    const timer = window.setTimeout(() => setShowCombatTip(false), 4000);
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

  const hasAliveRanged = playerUnits.some((u) => !u.isDestroyed && !u.isRetreated && !u.isRouting && u.range > 0);
  const hasAliveCavalry = playerUnits.some(
    (u) => !u.isDestroyed && !u.isRetreated && !u.isRouting && (u.typeId === 'cavalaria' || u.typeId === 'elefantes_guerra'),
  );

  return (
    <>
      {/* Barra Superior de Batalha */}
      <header
        data-testid="battle-top-bar"
        className="fixed top-0 left-0 right-0 z-30 h-16 px-4 surface-warroom border-b-2 border-bronze-600 flex items-center justify-between gap-4"
      >
        <div className="leading-tight shrink-0">
          <div className="font-display text-sm font-bold text-gold-300">
            Batalha de {battle.territoryName}
          </div>
          <div className="text-xs text-marble-300">
            {battle.phase === 'deployment' ? ptBR.battle.preBattle : ptBR.battle.activeCombat} •{' '}
            {ptBR.terrains[battle.terrain]} ({ptBR.battle.biomes[battle.biome ?? 'mediterranean']}) •{' '}
            {ptBR.battle.weather}: {ptBR.battle.weathers[battle.weather]}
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

      {/* Dica compacta que recolhe após 4s em combate */}
      {(battle.phase === 'deployment' || showCombatTip) && (
        <div className="fixed top-20 left-1/2 -translate-x-1/2 z-20 px-4 py-1 bg-warroom-950/80 border border-bronze-700/70 rounded-sm text-xs text-marble-200 pointer-events-none transition-opacity duration-300">
          {battle.phase === 'deployment' ? ptBR.battle.deploymentTip : ptBR.battle.combatTip}
        </div>
      )}

      {/* Painel Inferior de Unidades, Formações e Ordens */}
      <footer
        data-testid="battle-bottom-bar"
        className="fixed bottom-0 left-0 right-0 z-30 surface-warroom border-t-2 border-bronze-600 px-4 py-2.5 flex flex-col gap-2"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          {/* Formações (7) */}
          <div className="flex items-center gap-1 flex-wrap">
            <span className="font-display text-[10px] uppercase text-gold-400 mr-1">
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
                  className={`px-2 py-1 text-[10px] font-semibold uppercase rounded-sm border transition ${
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

          {/* Ordens Táticas */}
          <div className="flex items-center gap-1.5 flex-wrap">
            <button
              type="button"
              data-testid="btn-order-select-all"
              onClick={() =>
                setSelectedBattleUnits(
                  playerUnits.filter((u) => !u.isDestroyed && !u.isRetreated).map((u) => u.id),
                )
              }
              className="btn-bronze px-2.5 py-1 text-[10px] uppercase rounded-sm"
            >
              {ptBR.battle.selectAll}
            </button>
            <button
              type="button"
              data-testid="btn-order-attack"
              onClick={commandAttackNearest}
              className="btn-imperial px-2.5 py-1 text-[10px] font-bold uppercase rounded-sm flex items-center gap-1"
            >
              <GladiusIcon size={12} />
              {ptBR.battle.orders.attackNearest}
            </button>
            <button
              type="button"
              data-testid="btn-order-defend"
              onClick={commandDefendUnits}
              className="btn-bronze px-2.5 py-1 text-[10px] uppercase rounded-sm flex items-center gap-1"
            >
              <ScutumIcon size={12} />
              {ptBR.battle.orders.defend}
            </button>
            <button
              type="button"
              data-testid="btn-order-flank"
              onClick={commandFlankUnits}
              className="btn-bronze px-2.5 py-1 text-[10px] uppercase rounded-sm flex items-center gap-1"
            >
              <FlankIcon size={12} />
              {ptBR.battle.orders.flank}
            </button>
            <button
              type="button"
              data-testid="btn-order-charge"
              onClick={commandChargeUnits}
              disabled={!hasAliveCavalry}
              className={`px-2.5 py-1 text-[10px] font-bold uppercase rounded-sm transition ${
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
              className="btn-bronze px-2.5 py-1 text-[10px] uppercase rounded-sm flex items-center gap-1"
            >
              <ArcherIcon size={12} />
              {ptBR.battle.orders.fireArrows}
            </button>
            <button
              type="button"
              data-testid="btn-order-retreat"
              onClick={commandRetreatUnits}
              className="btn-bronze px-2.5 py-1 text-[10px] uppercase rounded-sm flex items-center gap-1 hover:bg-imperial-800"
            >
              <FlagIcon size={12} />
              {ptBR.battle.orders.retreat}
            </button>
          </div>
        </div>

        {/* Cartões das Unidades Romanas */}
        <div className="flex items-center gap-2 overflow-x-auto roman-scroll pb-0.5">
          {playerUnits.map((u) => {
            const selected = selectedIds.includes(u.id);
            const hpPct = u.initialSoldiers > 0 ? Math.max(0, (u.soldiers / u.initialSoldiers) * 100) : 0;
            const moralePct = u.maxMorale > 0 ? Math.max(0, (u.morale / u.maxMorale) * 100) : 0;
            const inactive = u.isDestroyed || u.isRetreated;
            return (
              <button
                key={u.id}
                type="button"
                data-testid={`battle-unit-card-${u.id}`}
                disabled={inactive}
                onClick={() => setSelectedBattleUnits([u.id])}
                className={`min-w-[148px] px-2.5 py-1.5 rounded-sm border text-left transition shrink-0 ${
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
                <div className="h-1.5 w-full bg-warroom-950 mt-1 rounded-xs overflow-hidden">
                  <div className="h-full bg-imperial-500" style={{ width: `${hpPct}%` }} />
                </div>
                <div className="h-1 w-full bg-warroom-950 mt-0.5 rounded-xs overflow-hidden">
                  <div
                    className={`h-full ${u.isRouting ? 'bg-marble-400' : 'bg-gold-400'}`}
                    style={{ width: `${moralePct}%` }}
                  />
                </div>
                <div className="text-[10px] text-marble-400 flex justify-between mt-0.5">
                  <span>{FORMATION_DEFS.find((f) => f.id === u.formation)?.name}</span>
                  <span>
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
