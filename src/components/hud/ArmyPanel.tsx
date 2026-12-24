import { useState } from 'react';
import { PortraitImage } from '@/components/icons/PortraitImage';
import { FlagIcon, GladiusIcon, UnitIcon } from '@/components/icons/RomanIcons';
import { computeVisibilityMap } from '@/campaign/fogOfWar';
import { getReachableDestinations } from '@/campaign/strategicPathfinding';
import { FACTION_BY_ID, TERRITORY_BY_ID, UNIT_BY_ID } from '@/core/dataRegistry';
import { getArmiesInTerritory, getArmyTotalSoldiers } from '@/military/militarySystem';
import { ptBR } from '@/localization/pt-BR';
import { useGameStore } from '@/store/gameStore';

export function ArmyPanel() {
  const [collapsed, setCollapsed] = useState(false);
  const campaign = useGameStore((s) => s.campaign);
  const selectedArmyId = useGameStore((s) => s.selectedArmyId);
  const requestArmyMove = useGameStore((s) => s.requestArmyMove);
  const splitSelectedArmy = useGameStore((s) => s.splitSelectedArmy);
  const mergeSelectedArmies = useGameStore((s) => s.mergeSelectedArmies);

  if (!campaign || !selectedArmyId) return null;
  const army = campaign.armies[selectedArmyId];
  if (!army || army.factionId !== 'rome') return null;

  const destinations = getReachableDestinations(campaign, army);
  const visibility = computeVisibilityMap(campaign, 'rome');
  const otherRomeArmies = getArmiesInTerritory(campaign, army.territoryId).filter(
    (a) => a.factionId === 'rome' && a.id !== army.id,
  );
  const totalSoldiers = getArmyTotalSoldiers(army);
  const upkeep = army.units.reduce((s, u) => s + UNIT_BY_ID[u.typeId].upkeep, 0);

  return (
    <aside
      data-testid="army-panel"
      className={`fixed right-4 bottom-4 z-20 ${
        collapsed ? 'w-[300px]' : 'w-[320px] xl:w-[350px]'
      } max-w-[92vw] max-h-[calc(100vh-5.5rem)] overflow-y-auto roman-scroll surface-warroom surface-bronze-frame rounded-sm p-3.5 flex flex-col gap-2.5 transition-[width] duration-150`}
    >
      <div className="flex items-center gap-3">
        <PortraitImage
          src={army.general.portrait}
          alt={army.general.name}
          className="w-12 h-12 object-cover rounded-sm border-2 border-gold-400 shrink-0"
        />
        <div className="min-w-0 flex-1">
          <div className="flex items-center justify-between gap-2">
            <h3 className="font-display text-sm font-bold text-gold-300 truncate">
              {army.name}
            </h3>
            <button
              type="button"
              data-testid="btn-toggle-army-panel"
              onClick={() => setCollapsed((c) => !c)}
              className="btn-bronze px-2 py-0.5 text-[10px] rounded-sm shrink-0"
              title={collapsed ? 'Expandir painel da legião' : 'Recolher painel da legião'}
            >
              {collapsed ? 'Expandir' : 'Recolher'}
            </button>
          </div>
          <p className="text-[11px] text-marble-200 truncate">
            {ptBR.army.general}: {army.general.name} (Cmd. {army.general.commandSkill})
          </p>
          <p className="text-[11px] text-marble-300 mt-0.5">
            {totalSoldiers} {ptBR.army.soldiers} • {ptBR.army.movement}: {army.movementPoints}/{army.maxMovementPoints} • {upkeep} den./t.
          </p>
        </div>
      </div>

      {!collapsed && (
        <>
          {/* Unidades compactas */}
          <div className="flex flex-wrap gap-1.5 max-h-28 overflow-y-auto roman-scroll">
            {army.units.map((u) => (
              <span
                key={u.id}
                className="inline-flex items-center gap-1 px-2 py-1 text-[11px] bg-warroom-900 border border-bronze-700 rounded-sm text-ivory-100"
              >
                <UnitIcon typeId={u.typeId} size={13} />
                {UNIT_BY_ID[u.typeId].name} ({u.soldiers})
              </span>
            ))}
          </div>

          {/* Destinos alcançáveis (Marchar ou Atacar) */}
          <div>
            <div className="font-display text-[11px] uppercase tracking-wider text-gold-400 mb-1.5 flex items-center gap-1.5">
              <FlagIcon size={13} />
              {ptBR.army.moveTo}
            </div>
            {destinations.length === 0 ? (
              <p className="text-xs text-marble-400 italic">{ptBR.army.noMovementLeft}</p>
            ) : (
              <div className="flex flex-col gap-1.5 max-h-44 overflow-y-auto roman-scroll pr-0.5">
                {destinations.map((dest) => {
                  const tDef = TERRITORY_BY_ID[dest.territoryId];
                  const tState = campaign.territories[dest.territoryId];
                  const owner = FACTION_BY_ID[tState.ownerId];
                  const enemyArmiesHere = !dest.isFriendly
                    ? getArmiesInTerritory(campaign, dest.territoryId).filter(
                        (a) => a.factionId === tState.ownerId,
                      )
                    : [];
                  const estEnemy =
                    enemyArmiesHere.reduce((s, a) => s + getArmyTotalSoldiers(a), 0) +
                    Math.max(60, Math.min(150, Math.round(tState.garrisonPower * 0.65)));
                  const showEst = !dest.isFriendly && visibility[dest.territoryId] === 'visible';
                  return (
                    <button
                      key={dest.territoryId}
                      type="button"
                      data-testid={`btn-move-to-${dest.territoryId}`}
                      onClick={() => requestArmyMove(army.id, dest.territoryId)}
                      className={`w-full px-3 py-2 rounded-sm text-left flex items-center justify-between gap-2 text-xs border transition ${
                        dest.isEnemyAtWar
                          ? 'bg-imperial-900/90 border-gold-400 text-ivory-100 hover:bg-imperial-800'
                          : dest.requiresWarDeclaration
                            ? 'bg-bronze-900/90 border-imperial-600 text-gold-300 hover:bg-imperial-900'
                            : 'bg-warroom-900 border-bronze-600 text-marble-200 hover:border-gold-400'
                      }`}
                    >
                      <span className="font-display font-bold flex items-center gap-1.5 truncate">
                        {!dest.isFriendly && <GladiusIcon size={14} />}
                        {tDef?.name ?? dest.territoryId}
                      </span>
                      <span className="font-serif text-[11px] opacity-90 whitespace-nowrap shrink-0">
                        {dest.isFriendly
                          ? 'Reforçar'
                          : dest.isEnemyAtWar
                            ? `${owner.shortName}${showEst ? ` (~${estEnemy})` : ''} • Atacar`
                            : `${owner.shortName}${showEst ? ` (~${estEnemy})` : ''} • Declarar Guerra`}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* Reorganização */}
          <div className="flex gap-2 pt-1 border-t border-bronze-700/60">
            {army.units.length >= 2 && (
              <button
                type="button"
                data-testid="btn-split-army"
                onClick={() => splitSelectedArmy(army.id)}
                className="btn-bronze flex-1 py-1.5 text-[11px] uppercase rounded-sm"
              >
                {ptBR.army.splitArmy}
              </button>
            )}
            {otherRomeArmies.length > 0 && (
              <button
                type="button"
                data-testid="btn-merge-army"
                onClick={() => mergeSelectedArmies(army.id, otherRomeArmies[0].id)}
                className="btn-bronze flex-1 py-1.5 text-[11px] uppercase rounded-sm"
              >
                {ptBR.army.mergeArmy}
              </button>
            )}
          </div>
        </>
      )}
    </aside>
  );
}
