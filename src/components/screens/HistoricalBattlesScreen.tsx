import { useEffect, useMemo, useState } from 'react';
import { PortraitImage } from '@/components/icons/PortraitImage';
import {
  GladiusIcon,
  LaurelIcon,
  ScutumIcon,
  UnitIcon,
} from '@/components/icons/RomanIcons';
import {
  DIFFICULTY_BY_ID,
  FACTION_BY_ID,
  HISTORICAL_BATTLE_DEFS,
} from '@/core/dataRegistry';
import {
  getHistoricalCompletionSummary,
  summarizeHistoricalRoster,
} from '@/historical/historicalBattleEngine';
import type {
  DifficultyId,
  FactionId,
  HistoricalBattleDefinition,
  HistoricalDifficultyRating,
} from '@/core/types';
import { ptBR } from '@/localization/pt-BR';
import { useGameStore } from '@/store/gameStore';

const DIFFICULTIES: DifficultyId[] = ['recruta', 'legado', 'consul'];
const FACTION_FILTERS: Array<'all' | FactionId> = [
  'all',
  'carthage',
  'macedon',
  'seleucid',
  'gaul',
  'egypt',
];

function getTerrainBannerPath(battle: HistoricalBattleDefinition): string {
  if (battle.environmentTheme) {
    return `./assets/images/terrains/terrain_${battle.environmentTheme}.webp`;
  }
  if (battle.biome === 'arid') return './assets/images/battle_terrain_desert.jpg';
  if (battle.biome === 'forest' || battle.terrain === 'floresta') {
    return './assets/images/battle_terrain_forest.jpg';
  }
  if (battle.terrain === 'colina') return './assets/images/battle_terrain_hills.jpg';
  return './assets/images/battle_terrain_plains.jpg';
}

function getRatingBadgeClass(rating: HistoricalDifficultyRating): string {
  if (rating === 'lendaria') {
    return 'bg-imperial-900 text-gold-300 border-gold-400';
  }
  if (rating === 'dificil') {
    return 'bg-bronze-900 text-ivory-100 border-bronze-500';
  }
  return 'bg-olive-900 text-ivory-100 border-olive-600';
}

export function HistoricalBattlesScreen() {
  const historicalProgress = useGameStore((s) => s.historicalProgress);
  const activeHistoricalBattleId = useGameStore((s) => s.activeHistoricalBattleId);
  const activeHistoricalDifficulty = useGameStore((s) => s.activeHistoricalDifficulty);
  const setScreen = useGameStore((s) => s.setScreen);
  const startHistoricalBattle = useGameStore((s) => s.startHistoricalBattle);

  const [factionFilter, setFactionFilter] = useState<'all' | FactionId>('all');
  const [selectedId, setSelectedId] = useState<string>(
    activeHistoricalBattleId && HISTORICAL_BATTLE_DEFS.some((b) => b.id === activeHistoricalBattleId)
      ? activeHistoricalBattleId
      : (HISTORICAL_BATTLE_DEFS[0]?.id ?? ''),
  );
  const [difficulty, setDifficulty] = useState<DifficultyId>(activeHistoricalDifficulty);
  const [bannerError, setBannerError] = useState(false);

  const filteredBattles = useMemo(() => {
    if (factionFilter === 'all') return HISTORICAL_BATTLE_DEFS;
    return HISTORICAL_BATTLE_DEFS.filter((b) => b.enemyFactionId === factionFilter);
  }, [factionFilter]);

  const selectedBattle = useMemo(() => {
    const exact = filteredBattles.find((b) => b.id === selectedId);
    return exact ?? filteredBattles[0] ?? HISTORICAL_BATTLE_DEFS[0];
  }, [filteredBattles, selectedId]);

  useEffect(() => {
    setBannerError(false);
  }, [selectedBattle?.id]);

  if (!selectedBattle) return null;

  const summary = getHistoricalCompletionSummary(historicalProgress);
  const selectedRecord = historicalProgress[selectedBattle.id];
  const enemyFaction = FACTION_BY_ID[selectedBattle.enemyFactionId];
  const playerRoster = summarizeHistoricalRoster(selectedBattle.playerUnits);
  const enemyRoster = summarizeHistoricalRoster(selectedBattle.enemyUnits);
  const terrainBanner = getTerrainBannerPath(selectedBattle);

  return (
    <div
      data-testid="historical-battles-screen"
      className="relative w-full h-full flex items-center justify-center p-3 md:p-5 overflow-hidden"
    >
      <img
        src="./assets/images/hero_command_room.jpg"
        alt="Sala de comando militar romana"
        className="absolute inset-0 w-full h-full object-cover opacity-35 blur-[2px]"
      />
      <div className="absolute inset-0 bg-warroom-950/76" />
      <div className="sun-dust-layer absolute inset-0" />

      <div className="relative z-10 w-full max-w-6xl h-[92vh] max-h-[92vh] surface-marble surface-bronze-frame roman-ornate-frame rounded-sm p-4 md:p-6 flex flex-col overflow-hidden">
        {/* Cabeçalho */}
        <header className="relative z-10 flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-bronze-600/70 shrink-0">
          <div className="min-w-0">
            <p className="font-display text-[10px] md:text-xs uppercase tracking-[0.2em] text-imperial-800 font-bold">
              {ptBR.historical.subtitle}
            </p>
            <div className="flex items-center gap-3 flex-wrap">
              <h1 className="font-display text-2xl md:text-3xl font-black text-warroom-950 leading-tight">
                {ptBR.historical.title}
              </h1>
              <span
                data-testid="historical-progress-badge"
                className="inline-flex items-center gap-1.5 px-2.5 py-0.5 text-xs font-display font-bold uppercase rounded-sm bg-imperial-900 text-gold-300 border border-gold-500"
              >
                <LaurelIcon size={13} />
                {summary.completed} / {summary.total} {ptBR.historical.victoriesLabel}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              data-testid="btn-back-to-menu"
              onClick={() => setScreen('menu')}
              className="btn-bronze px-4 py-1.5 text-xs font-bold uppercase rounded-sm"
            >
              {ptBR.menu.back}
            </button>
          </div>
        </header>

        {/* Filtros por potência adversária */}
        <nav className="relative z-10 flex items-center gap-1.5 flex-wrap py-2.5 shrink-0">
          {FACTION_FILTERS.map((fid) => {
            const active = factionFilter === fid;
            const label =
              fid === 'all' ? ptBR.historical.filterAll : FACTION_BY_ID[fid].shortName;
            return (
              <button
                key={fid}
                type="button"
                data-testid={`btn-filter-faction-${fid}`}
                onClick={() => setFactionFilter(fid)}
                className={`px-3 py-1 text-[11px] font-display font-bold uppercase rounded-sm border transition ${
                  active
                    ? 'bg-imperial-900 text-gold-300 border-gold-400 shadow-sm'
                    : 'bg-ivory-100/85 text-bronze-900 border-bronze-500 hover:border-imperial-700'
                }`}
              >
                {label}
              </button>
            );
          })}
        </nav>

        {/* Corpo em duas colunas roláveis independentemente */}
        <div className="relative z-10 flex-1 min-h-0 grid grid-cols-1 lg:grid-cols-12 gap-4 overflow-hidden">
          {/* Coluna Esquerda: Cronologia */}
          <div className="lg:col-span-5 h-full min-h-0 overflow-y-auto roman-scroll pr-1 flex flex-col gap-2">
            {filteredBattles.length === 0 ? (
              <div className="surface-parchment p-4 rounded-sm text-sm text-bronze-900 italic">
                {ptBR.historical.noBattlesFiltered}
              </div>
            ) : (
              filteredBattles.map((battle) => {
                const isSelected = battle.id === selectedBattle.id;
                const rec = historicalProgress[battle.id];
                const fac = FACTION_BY_ID[battle.enemyFactionId];
                return (
                  <button
                    key={battle.id}
                    type="button"
                    data-testid={`historical-battle-card-${battle.id}`}
                    onClick={() => setSelectedId(battle.id)}
                    className={`w-full text-left rounded-sm border-2 overflow-hidden flex shrink-0 ${
                      isSelected
                        ? 'bg-imperial-900 text-ivory-100 border-gold-400 shadow-md'
                        : 'surface-parchment text-warroom-950 border-bronze-500/80 hover:border-imperial-700'
                    }`}
                  >
                    <div
                      className="w-1.5 shrink-0"
                      style={{ backgroundColor: fac.color }}
                    />
                    <div className="flex-1 min-w-0 p-2.5 md:p-3">
                      <div className="flex items-center justify-between gap-2 mb-0.5">
                        <span
                          className={`text-[10px] font-display font-bold uppercase tracking-wider ${
                            isSelected ? 'text-gold-300' : 'text-imperial-800'
                          }`}
                        >
                          {battle.yearLabel} • {battle.era}
                        </span>
                        <span
                          className={`px-1.5 py-0.5 text-[9px] font-display font-bold uppercase rounded-xs border shrink-0 ${getRatingBadgeClass(
                            battle.difficultyRating,
                          )}`}
                        >
                          {ptBR.historical.ratings[battle.difficultyRating]}
                        </span>
                      </div>

                      <div className="flex items-center justify-between gap-2">
                        <h3 className="font-display text-sm md:text-[15px] font-bold truncate">
                          {battle.title}
                        </h3>
                        {rec?.completed && (
                          <span className="inline-flex items-center gap-1 px-1.5 py-0.5 text-[9px] font-display font-bold uppercase rounded-xs bg-gold-500/20 text-gold-300 border border-gold-400 shrink-0">
                            <LaurelIcon size={11} />
                            {rec.bestDifficulty
                              ? DIFFICULTY_BY_ID[rec.bestDifficulty].label
                              : ptBR.historical.completedBadge}
                          </span>
                        )}
                      </div>

                      <div
                        className={`text-[11px] flex items-center justify-between gap-2 mt-0.5 ${
                          isSelected ? 'text-marble-200' : 'text-bronze-800'
                        }`}
                      >
                        <span className="truncate">
                          Roma vs {fac.shortName} • {battle.location}
                        </span>
                        <span className="shrink-0">
                          {ptBR.terrains[battle.terrain]}
                        </span>
                      </div>
                    </div>
                  </button>
                );
              })
            )}
          </div>

          {/* Coluna Direita: Dossiê + Barra Fixa de Lançamento */}
          <div className="lg:col-span-7 h-full min-h-0 flex flex-col overflow-hidden surface-parchment rounded-sm border border-bronze-600/80">
            {/* Área rolável do dossiê */}
            <div className="flex-1 min-h-0 overflow-y-auto roman-scroll">
              {/* Banner de terreno */}
              <div className="relative h-32 md:h-36 w-full overflow-hidden border-b-2 border-bronze-700 bg-gradient-to-b from-bronze-900 via-warroom-950 to-imperial-950">
                {!bannerError && (
                  <img
                    src={terrainBanner}
                    alt={selectedBattle.location}
                    onError={() => setBannerError(true)}
                    className="absolute inset-0 w-full h-full object-cover"
                  />
                )}
                <div className="absolute inset-0 bg-gradient-to-t from-warroom-950/92 via-warroom-950/48 to-warroom-950/20" />
                <div className="absolute inset-x-0 bottom-0 p-3 md:p-4 flex items-end justify-between gap-3">
                  <div className="min-w-0">
                    <div className="text-[10px] font-display uppercase tracking-[0.18em] text-gold-300 font-bold">
                      {selectedBattle.yearLabel} • {selectedBattle.era} • {selectedBattle.location}
                    </div>
                    <h2 className="font-display text-xl md:text-2xl font-black text-ivory-100 leading-tight truncate">
                      {selectedBattle.title}
                    </h2>
                  </div>
                  <div className="text-right shrink-0 text-[10px] md:text-[11px] font-display uppercase text-marble-200">
                    <div>
                      {ptBR.terrains[selectedBattle.terrain]} (
                      {selectedBattle.environmentTheme
                        ? ptBR.battle.environments[selectedBattle.environmentTheme]
                        : ptBR.battle.biomes[selectedBattle.biome]}
                      )
                    </div>
                    <div className="text-gold-300">
                      {ptBR.battle.weather}: {ptBR.battle.weathers[selectedBattle.weather]}
                    </div>
                  </div>
                </div>
              </div>

              <div className="p-3 md:p-4 flex flex-col gap-3">
                {/* Comandantes frente a frente */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <div className="flex items-center gap-2.5 p-2 rounded-sm bg-ivory-100/80 border border-imperial-700/60">
                    <PortraitImage
                      src={selectedBattle.playerPortrait}
                      alt={selectedBattle.playerCommander}
                      className="w-12 h-12 object-cover rounded-sm border border-gold-600 shrink-0"
                    />
                    <div className="min-w-0">
                      <div className="text-[9.5px] font-display uppercase font-bold text-imperial-800">
                        República de Roma • {ptBR.historical.commandSkill}{' '}
                        {selectedBattle.playerCommanderSkill}
                      </div>
                      <div className="font-display text-xs md:text-[13px] font-bold text-warroom-950 leading-tight">
                        {selectedBattle.playerCommander}
                      </div>
                      <div className="text-[11px] text-bronze-800">
                        {playerRoster.totalSoldiers} {ptBR.historical.soldiers} •{' '}
                        {playerRoster.unitCount} {ptBR.historical.cohorts}
                      </div>
                    </div>
                  </div>

                  <div
                    className="flex items-center gap-2.5 p-2 rounded-sm bg-ivory-100/80 border"
                    style={{ borderColor: enemyFaction.color }}
                  >
                    <PortraitImage
                      src={selectedBattle.enemyPortrait}
                      alt={selectedBattle.enemyCommander}
                      className="w-12 h-12 object-cover rounded-sm border border-bronze-600 shrink-0"
                    />
                    <div className="min-w-0">
                      <div
                        className="text-[9.5px] font-display uppercase font-bold"
                        style={{ color: enemyFaction.color }}
                      >
                        {enemyFaction.shortName} • {ptBR.historical.commandSkill}{' '}
                        {selectedBattle.enemyCommanderSkill}
                      </div>
                      <div className="font-display text-xs md:text-[13px] font-bold text-warroom-950 leading-tight">
                        {selectedBattle.enemyCommander}
                      </div>
                      <div className="text-[11px] text-bronze-800">
                        {enemyRoster.totalSoldiers} {ptBR.historical.soldiers} •{' '}
                        {enemyRoster.unitCount} {ptBR.historical.cohorts}
                      </div>
                    </div>
                  </div>
                </div>

                {/* Resumo Histórico e Nota Tática */}
                <div className="grid grid-cols-1 md:grid-cols-12 gap-2.5">
                  <div className="md:col-span-7 p-2.5 rounded-sm bg-ivory-100/75 border border-bronze-400/70">
                    <div className="font-display text-[10px] uppercase font-bold text-bronze-900 mb-1">
                      {ptBR.historical.contextTitle}
                    </div>
                    <p className="text-xs text-warroom-950 leading-relaxed">
                      {selectedBattle.summary}
                    </p>
                  </div>
                  <div className="md:col-span-5 p-2.5 rounded-sm bg-imperial-900/10 border border-imperial-700/40">
                    <div className="font-display text-[10px] uppercase font-bold text-imperial-800 mb-1 flex items-center gap-1">
                      <ScutumIcon size={12} />
                      {ptBR.historical.tacticalTipTitle}
                    </div>
                    <p className="text-xs text-warroom-950 leading-relaxed">
                      {selectedBattle.tacticalTip}
                    </p>
                  </div>
                </div>

                {/* Recorde local (se já jogada) */}
                {selectedRecord && (
                  <div className="px-3 py-1.5 rounded-sm bg-gold-500/12 border border-gold-600/50 flex flex-wrap items-center justify-between gap-2 text-[11px] text-warroom-950">
                    <span className="font-display uppercase font-bold text-bronze-900 flex items-center gap-1">
                      <LaurelIcon size={13} className="text-gold-600" />
                      {ptBR.historical.bestRecord}:{' '}
                      {selectedRecord.completed
                        ? `${DIFFICULTY_BY_ID[selectedRecord.bestDifficulty ?? 'legado'].label} • ${selectedRecord.bestSurvivorsPct}% ${ptBR.historical.survivorsPct}`
                        : 'Sem vitória ainda'}
                    </span>
                    <span className="text-bronze-800">
                      {ptBR.historical.attempts}: <strong>{selectedRecord.attempts}</strong>
                      {selectedRecord.bestDurationSeconds != null && (
                        <>
                          {' '}
                          • Melhor tempo: <strong>{selectedRecord.bestDurationSeconds}s</strong>
                        </>
                      )}
                    </span>
                  </div>
                )}

                {/* Ordem de Batalha */}
                <div>
                  <div className="font-display text-[10px] uppercase font-bold text-bronze-900 mb-1.5">
                    {ptBR.historical.orderOfBattleTitle}
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <div className="p-2 rounded-sm bg-ivory-100/75 border border-bronze-400/70">
                      <div className="text-[10px] font-display uppercase font-bold text-imperial-800 mb-1">
                        {ptBR.historical.romanForces}
                      </div>
                      <ul className="flex flex-col gap-1">
                        {playerRoster.items.map((item) => (
                          <li
                            key={`p_${item.typeId}`}
                            className="flex items-center justify-between gap-2 text-xs text-warroom-950"
                          >
                            <span className="flex items-center gap-1.5 min-w-0">
                              <UnitIcon typeId={item.typeId} size={13} />
                              <span className="truncate">
                                {item.count}x {item.name}
                              </span>
                              {item.isElite && (
                                <span className="px-1 py-0 text-[8.5px] font-display font-bold uppercase bg-imperial-900 text-gold-300 border border-gold-500 rounded-xs shrink-0">
                                  {ptBR.historical.eliteBadge}
                                </span>
                              )}
                            </span>
                            <span className="text-[11px] text-bronze-800 shrink-0">
                              {item.totalSoldiers}
                            </span>
                          </li>
                        ))}
                      </ul>
                    </div>

                    <div className="p-2 rounded-sm bg-ivory-100/75 border border-bronze-400/70">
                      <div
                        className="text-[10px] font-display uppercase font-bold mb-1"
                        style={{ color: enemyFaction.color }}
                      >
                        {ptBR.historical.enemyForces} ({enemyFaction.shortName})
                      </div>
                      <ul className="flex flex-col gap-1">
                        {enemyRoster.items.map((item) => (
                          <li
                            key={`e_${item.typeId}`}
                            className="flex items-center justify-between gap-2 text-xs text-warroom-950"
                          >
                            <span className="flex items-center gap-1.5 min-w-0">
                              <UnitIcon typeId={item.typeId} size={13} />
                              <span className="truncate">
                                {item.count}x {item.name}
                              </span>
                              {item.isElite && (
                                <span className="px-1 py-0 text-[8.5px] font-display font-bold uppercase bg-imperial-900 text-gold-300 border border-gold-500 rounded-xs shrink-0">
                                  {ptBR.historical.eliteBadge}
                                </span>
                              )}
                            </span>
                            <span className="text-[11px] text-bronze-800 shrink-0">
                              {item.totalSoldiers}
                            </span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Barra fixa inferior de dificuldade e início */}
            <div className="shrink-0 border-t-2 border-bronze-700 bg-warroom-950/95 px-3 md:px-4 py-2.5 flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 flex-wrap">
                <span className="font-display text-[10px] uppercase text-gold-300 mr-0.5">
                  {ptBR.historical.difficultyLabel}:
                </span>
                {DIFFICULTIES.map((dId) => {
                  const active = difficulty === dId;
                  return (
                    <button
                      key={dId}
                      type="button"
                      data-testid={`btn-hist-diff-${dId}`}
                      onClick={() => setDifficulty(dId)}
                      className={`px-2.5 py-1 text-[10.5px] font-display font-bold uppercase rounded-sm border transition ${
                        active
                          ? 'bg-imperial-800 text-gold-300 border-gold-400'
                          : 'btn-bronze opacity-85 hover:opacity-100'
                      }`}
                    >
                      {DIFFICULTY_BY_ID[dId].label}
                    </button>
                  );
                })}
              </div>

              <button
                type="button"
                data-testid="btn-launch-historical-battle"
                onClick={() => startHistoricalBattle(selectedBattle.id, difficulty)}
                className="btn-imperial px-5 py-2 rounded-sm text-xs md:text-sm font-bold uppercase flex items-center gap-2 shrink-0"
              >
                <GladiusIcon size={15} />
                {ptBR.historical.launchBattle}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
