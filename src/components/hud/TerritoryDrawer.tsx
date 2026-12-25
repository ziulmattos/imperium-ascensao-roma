import { useEffect, useState } from 'react';
import {
  BuildingIcon,
  CloseIcon,
  DenariusIcon,
  FortressIcon,
  RevoltIcon,
  UnitIcon,
  UsersIcon,
} from '@/components/icons/RomanIcons';
import { computeVisibilityMap } from '@/campaign/fogOfWar';
import {
  BUILDING_DEFS,
  FACTION_BY_ID,
  TAX_POLICY_BY_ID,
  TERRITORY_BY_ID,
  UNIT_DEFS,
} from '@/core/dataRegistry';
import {
  canBuildInTerritory,
  getTerritoryEconomy,
} from '@/economy/economySystem';
import {
  canRecruitUnit,
  getArmiesInTerritory,
  getArmyTotalSoldiers,
} from '@/military/militarySystem';
import type { TaxLevel } from '@/core/types';
import { formatText, ptBR } from '@/localization/pt-BR';
import { useGameStore } from '@/store/gameStore';

type DrawerTab = 'overview' | 'buildings' | 'recruit';
const TAX_LEVELS: TaxLevel[] = ['baixa', 'normal', 'alta', 'extorsiva'];

export function TerritoryDrawer() {
  const [tab, setTab] = useState<DrawerTab>('overview');
  const campaign = useGameStore((s) => s.campaign);
  const selectedTerritoryId = useGameStore((s) => s.selectedTerritoryId);
  const selectTerritory = useGameStore((s) => s.selectTerritory);
  const selectArmy = useGameStore((s) => s.selectArmy);
  const changeTaxLevel = useGameStore((s) => s.changeTaxLevel);
  const buildInTerritory = useGameStore((s) => s.buildInTerritory);
  const recruitInTerritory = useGameStore((s) => s.recruitInTerritory);

  const selectedState = campaign && selectedTerritoryId ? campaign.territories[selectedTerritoryId] : null;
  const isSelectedPlayerOwned = selectedState?.ownerId === 'rome';

  useEffect(() => {
    if (!isSelectedPlayerOwned && tab !== 'overview') {
      setTab('overview');
    }
  }, [selectedTerritoryId, isSelectedPlayerOwned, tab]);

  if (!campaign || !selectedTerritoryId) return null;
  const def = TERRITORY_BY_ID[selectedTerritoryId];
  const state = selectedState;
  if (!def || !state) return null;

  const owner = FACTION_BY_ID[state.ownerId];
  const isPlayerOwned = state.ownerId === 'rome';
  const visibility = computeVisibilityMap(campaign, 'rome')[state.id];
  const isShrouded = visibility === 'shrouded' && !isPlayerOwned;
  const eco = getTerritoryEconomy(campaign, state);
  const armiesHere = getArmiesInTerritory(campaign, state.id);

  return (
    <aside
      data-testid="territory-drawer"
      className="fixed left-4 top-20 max-h-[calc(100vh-6rem)] z-20 w-[320px] xl:w-[360px] max-w-[92vw] surface-marble surface-bronze-frame rounded-sm flex flex-col overflow-hidden"
    >
      {/* Cabeçalho da Província */}
      <div
        className="px-4 py-3 text-ivory-100 flex items-start justify-between border-b-2 border-gold-500/70"
        style={{ background: `linear-gradient(135deg, ${owner.color} 0%, #241910 100%)` }}
      >
        <div>
          <div className="flex items-center gap-2 text-[11px] font-display uppercase tracking-widest text-gold-300">
            <span>{def.regionLabel}</span>
            {def.isRome && <span>• {ptBR.territory.romeBadge}</span>}
            {!def.isRome && def.isCapital && state.ownerId === def.initialOwner && (
              <span>• {ptBR.territory.capitalBadge}</span>
            )}
          </div>
          <h2 className="font-display text-2xl font-bold leading-tight mt-0.5">
            {def.name}
          </h2>
          <p className="text-xs text-marble-200 mt-0.5">
            {def.capitalCityName ? `${def.capitalCityName} • ` : ''}
            {ptBR.territory.ownerLabel}: {owner.name} • {ptBR.terrains[def.terrain]}
            {def.isCoastal ? ` • ${ptBR.territory.coastalBadge}` : ''}
          </p>
        </div>
        <button
          type="button"
          data-testid="btn-close-territory-drawer"
          onClick={() => selectTerritory(null)}
          className="text-marble-200 hover:text-gold-300 p-1"
          aria-label={ptBR.common.close}
        >
          <CloseIcon size={18} />
        </button>
      </div>

      {/* Abas */}
      <div className="grid grid-cols-3 border-b border-bronze-600/70 bg-parchment-300/80">
        <TabButton
          testId="tab-territory-overview"
          active={tab === 'overview'}
          onClick={() => setTab('overview')}
          label={ptBR.territory.tabOverview}
        />
        <TabButton
          testId="tab-territory-buildings"
          active={tab === 'buildings'}
          onClick={() => setTab('buildings')}
          label={ptBR.territory.tabBuildings}
          disabled={!isPlayerOwned}
        />
        <TabButton
          testId="tab-territory-recruit"
          active={tab === 'recruit'}
          onClick={() => setTab('recruit')}
          label={ptBR.territory.tabRecruit}
          disabled={!isPlayerOwned}
        />
      </div>

      {/* Conteúdo */}
      <div className="flex-1 overflow-y-auto roman-scroll p-3.5 xl:p-4 flex flex-col gap-3">
        {tab === 'overview' && isShrouded && (
          <>
            <div className="grid grid-cols-2 gap-2">
              <AttrCard label={ptBR.territory.culture} value={ptBR.cultures[state.culture]} />
              <AttrCard label={ptBR.territory.terrainLabel} value={ptBR.terrains[def.terrain]} />
              <AttrCard label="Acesso Marítimo" value={def.isCoastal ? ptBR.territory.coastalBadge : 'Interior'} />
              <AttrCard label={ptBR.territory.ownerLabel} value={owner.shortName} />
            </div>
            <div className="surface-parchment p-3.5 rounded-sm border-l-4 border-l-bronze-700" data-testid="territory-fog-notice">
              <div className="font-display text-xs uppercase font-bold text-bronze-900 mb-1.5">
                Sob Névoa de Guerra
              </div>
              <p className="text-xs italic text-bronze-800 leading-relaxed">
                População exata, riqueza, fortificações, obras e tropas estacionadas nesta província estão ocultas. Aproxime uma legião ou conquiste uma província vizinha para revelar informações militares.
              </p>
            </div>
          </>
        )}

        {tab === 'overview' && !isShrouded && (
          <>
            <div className="grid grid-cols-2 gap-2">
              <AttrCard label={ptBR.territory.population} value={state.population.toLocaleString('pt-BR')} />
              <AttrCard label={ptBR.territory.wealth} value={`${state.wealth} den.`} />
              <AttrCard label={ptBR.territory.agriculture} value={`${eco.foodProduction}`} />
              <AttrCard label={ptBR.territory.recruitmentCap} value={`${state.recruitmentCap}`} />
              <AttrCard label={ptBR.territory.happiness} value={`${state.happiness}%`} warn={state.happiness < 45} />
              <AttrCard label={ptBR.territory.loyalty} value={`${state.loyalty}%`} warn={state.loyalty < 45} />
              <AttrCard label={ptBR.territory.culture} value={ptBR.cultures[state.culture]} />
              <AttrCard label={ptBR.territory.infrastructure} value={`Nível ${state.infrastructure}`} />
              <AttrCard label={ptBR.territory.garrison} value={`${state.garrisonPower}`} icon={<FortressIcon size={13} />} />
              <AttrCard
                label={ptBR.territory.revoltRisk}
                value={`${state.revoltRisk}%`}
                warn={state.revoltRisk >= 60}
                icon={state.revoltRisk >= 60 ? <RevoltIcon size={13} /> : undefined}
              />
            </div>

            {isPlayerOwned && (
              <div className="surface-parchment p-3 rounded-sm">
                <div className="flex items-center justify-between mb-2">
                  <span className="font-display text-xs uppercase font-bold text-bronze-900">
                    {ptBR.territory.taxation}
                  </span>
                  <span className="text-xs font-semibold text-olive-700 flex items-center gap-1">
                    <DenariusIcon size={13} />
                    {ptBR.territory.incomeEstimate}: +{eco.taxIncome + eco.tradeIncome - eco.buildingUpkeep - eco.occupationCost}
                  </span>
                </div>
                <div className="grid grid-cols-4 gap-1">
                  {TAX_LEVELS.map((lvl) => {
                    const active = state.taxLevel === lvl;
                    return (
                      <button
                        key={lvl}
                        type="button"
                        data-testid={`btn-tax-${lvl}`}
                        onClick={() => changeTaxLevel(state.id, lvl)}
                        className={`px-0.5 py-1.5 text-[9.5px] xl:text-[10px] font-display font-bold tracking-normal whitespace-nowrap rounded-sm border transition ${
                          active
                            ? 'bg-imperial-800 text-gold-300 border-gold-400'
                            : 'bg-ivory-100 text-bronze-900 border-bronze-500 hover:border-imperial-700'
                        }`}
                      >
                        {TAX_POLICY_BY_ID[lvl].label}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Construções Atuais */}
            <div className="surface-parchment p-3 rounded-sm">
              <div className="font-display text-xs uppercase font-bold text-bronze-900 mb-2">
                {ptBR.territory.tabBuildings} ({state.buildings.length})
              </div>
              <div className="flex flex-wrap gap-1.5">
                {state.buildings.length === 0 && (
                  <span className="text-xs text-bronze-700 italic">Nenhuma obra erguida.</span>
                )}
                {state.buildings.map((bId) => {
                  const bDef = BUILDING_DEFS.find((b) => b.id === bId);
                  return (
                    <span
                      key={bId}
                      className="inline-flex items-center gap-1 px-2 py-1 text-xs bg-ivory-100 border border-bronze-500 rounded-sm text-warroom-950 font-semibold"
                    >
                      <BuildingIcon id={bId} size={13} />
                      {bDef?.name ?? bId}
                    </span>
                  );
                })}
              </div>
              {state.buildingQueue && (
                <div className="mt-2 text-xs text-imperial-800 font-semibold">
                  {formatText(ptBR.territory.buildingInProgress, {
                    turns: state.buildingQueue.turnsRemaining,
                  })}{' '}
                  — {BUILDING_DEFS.find((b) => b.id === state.buildingQueue?.buildingId)?.name}
                </div>
              )}
            </div>

            {/* Exércitos Presentes */}
            <div className="surface-parchment p-3 rounded-sm">
              <div className="font-display text-xs uppercase font-bold text-bronze-900 mb-2 flex items-center gap-1.5">
                <UsersIcon size={14} />
                Forças Estacionadas
              </div>
              {armiesHere.length === 0 ? (
                <p className="text-xs text-bronze-700 italic">{ptBR.territory.noArmyHere}</p>
              ) : (
                <div className="flex flex-col gap-1.5">
                  {armiesHere.map((army) => (
                    <button
                      key={army.id}
                      type="button"
                      data-testid={`btn-select-army-${army.id}`}
                      onClick={() => selectArmy(army.id)}
                      className="text-left px-2.5 py-2 bg-ivory-100 border border-bronze-500 hover:border-imperial-700 rounded-sm flex items-center justify-between"
                    >
                      <div>
                        <div className="font-display text-xs font-bold text-warroom-950">
                          {army.name}
                        </div>
                        <div className="text-[11px] text-bronze-800">
                          {army.general.name} • {army.units.length} unid.
                        </div>
                      </div>
                      <span className="font-serif text-sm font-bold text-imperial-800">
                        {getArmyTotalSoldiers(army)}
                      </span>
                    </button>
                  ))}
                </div>
              )}
            </div>
          </>
        )}

        {tab === 'buildings' && isPlayerOwned && (
          <div className="flex flex-col gap-2">
            {BUILDING_DEFS.map((bDef) => {
              const built = state.buildings.includes(bDef.id);
              const check = canBuildInTerritory(campaign, state.id, bDef.id);
              const inQueue = state.buildingQueue?.buildingId === bDef.id;
              return (
                <div
                  key={bDef.id}
                  data-testid={`building-card-${bDef.id}`}
                  className="surface-parchment p-3 rounded-sm flex flex-col gap-1.5"
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2 font-display text-sm font-bold text-warroom-950">
                      <BuildingIcon id={bDef.id} size={16} />
                      {bDef.name}
                    </div>
                    <span className="text-xs font-semibold text-bronze-800">
                      {bDef.cost} den. • {bDef.buildTurns} t.
                    </span>
                  </div>
                  <p className="text-xs text-bronze-900 leading-snug">{bDef.description}</p>
                  <div className="flex items-center justify-between mt-1">
                    <span className="text-[11px] text-bronze-700">
                      Manutenção: {bDef.upkeep} den./t.
                    </span>
                    {built ? (
                      <span className="text-xs font-display font-bold text-olive-700 uppercase">
                        {ptBR.territory.built}
                      </span>
                    ) : inQueue ? (
                      <span className="text-xs font-display font-bold text-imperial-800 uppercase">
                        {formatText(ptBR.territory.buildingInProgress, {
                          turns: state.buildingQueue!.turnsRemaining,
                        })}
                      </span>
                    ) : (
                      <button
                        type="button"
                        data-testid={`btn-build-${bDef.id}`}
                        disabled={!check.ok}
                        onClick={() => buildInTerritory(state.id, bDef.id)}
                        className="btn-imperial px-3 py-1 text-[11px] uppercase rounded-sm"
                        title={check.reason}
                      >
                        {ptBR.territory.build}
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {tab === 'recruit' && isPlayerOwned && (
          <div className="flex flex-col gap-2">
            {state.recruitQueue.length > 0 && (
              <div className="p-2.5 bg-imperial-900/90 text-ivory-100 rounded-sm border border-gold-500/60">
                <div className="font-display text-[11px] uppercase text-gold-300 font-bold mb-1">
                  {ptBR.territory.recruiting} ({state.recruitQueue.length}/3)
                </div>
                {state.recruitQueue.map((item, idx) => (
                  <div key={`${item.unitTypeId}_${idx}`} className="text-xs flex justify-between">
                    <span>{UNIT_DEFS.find((u) => u.id === item.unitTypeId)?.name}</span>
                    <span>{item.turnsRemaining} turno(s)</span>
                  </div>
                ))}
              </div>
            )}

            {UNIT_DEFS.filter((u) => u.factions.includes('rome')).map((uDef) => {
              const check = canRecruitUnit(campaign, state.id, uDef.id);
              const abilityLabels = (uDef.abilities ?? [])
                .map((abId) => ptBR.battle.abilities[abId]?.shortName)
                .filter(Boolean);
              return (
                <div
                  key={uDef.id}
                  data-testid={`recruit-card-${uDef.id}`}
                  className="surface-parchment p-3 rounded-sm flex flex-col gap-1"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5 font-display text-sm font-bold text-warroom-950 flex-wrap">
                      <UnitIcon typeId={uDef.id} size={16} />
                      <span>{uDef.name}</span>
                      {uDef.exclusiveFaction && (
                        <span className="px-1.5 py-0.5 text-[9px] font-display font-bold uppercase tracking-wider bg-imperial-900 text-gold-300 border border-gold-500 rounded-xs">
                          Elite
                        </span>
                      )}
                    </div>
                    <span className="text-xs font-bold text-imperial-800 shrink-0">
                      {uDef.recruitCost} den.
                    </span>
                  </div>
                  <p className="text-xs text-bronze-900 leading-snug">{uDef.description}</p>
                  {abilityLabels.length > 0 && (
                    <div className="text-[10px] font-semibold text-imperial-800">
                      Habilidades: {abilityLabels.join(' • ')}
                    </div>
                  )}
                  <div className="flex items-center justify-between text-[11px] text-bronze-800 pt-1">
                    <span>
                      ATQ {uDef.attack} • DEF {uDef.defense} • {uDef.soldiers} sold. • Manut. {uDef.upkeep}
                    </span>
                    <button
                      type="button"
                      data-testid={`btn-recruit-${uDef.id}`}
                      disabled={!check.ok}
                      onClick={() => recruitInTerritory(state.id, uDef.id)}
                      className="btn-imperial px-3 py-1 text-[11px] uppercase rounded-sm"
                      title={check.reason}
                    >
                      {ptBR.territory.recruit}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </aside>
  );
}

function TabButton({
  testId,
  active,
  disabled,
  onClick,
  label,
}: {
  testId: string;
  active: boolean;
  disabled?: boolean;
  onClick: () => void;
  label: string;
}) {
  return (
    <button
      type="button"
      data-testid={testId}
      disabled={disabled}
      onClick={onClick}
      className={`py-2.5 text-[11px] font-display font-bold uppercase border-b-2 transition ${
        active
          ? 'bg-marble-200 text-imperial-800 border-imperial-700'
          : 'text-bronze-800 border-transparent hover:bg-parchment-200'
      } disabled:opacity-40`}
    >
      {label}
    </button>
  );
}

function AttrCard({
  label,
  value,
  warn = false,
  icon,
}: {
  label: string;
  value: string;
  warn?: boolean;
  icon?: React.ReactNode;
}) {
  return (
    <div
      className={`p-2 rounded-sm border ${
        warn ? 'bg-imperial-900/15 border-imperial-700' : 'bg-ivory-100/80 border-bronze-400/70'
      }`}
    >
      <div className="text-[10px] font-display uppercase text-bronze-700 leading-none flex items-center gap-1">
        {icon}
        {label}
      </div>
      <div className={`font-serif text-base font-bold mt-0.5 ${warn ? 'text-imperial-800' : 'text-warroom-950'}`}>
        {value}
      </div>
    </div>
  );
}
