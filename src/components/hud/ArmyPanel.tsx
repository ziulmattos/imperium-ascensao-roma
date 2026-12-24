import { FlagIcon, GladiusIcon, UnitIcon } from '@/components/icons/RomanIcons';
import { getReachableDestinations } from '@/campaign/strategicPathfinding';
import { FACTION_BY_ID, TERRITORY_BY_ID, UNIT_BY_ID } from '@/core/dataRegistry';
import { getArmiesInTerritory, getArmyTotalSoldiers } from '@/military/militarySystem';
import { ptBR } from '@/localization/pt-BR';
import { useGameStore } from '@/store/gameStore';

export function ArmyPanel() {
  const campaign = useGameStore((s) => s.campaign);
  const selectedArmyId = useGameStore((s) => s.selectedArmyId);
  const moveArmy = useGameStore((s) => s.moveArmy);
  const splitSelectedArmy = useGameStore((s) => s.splitSelectedArmy);
  const mergeSelectedArmies = useGameStore((s) => s.mergeSelectedArmies);

  if (!campaign || !selectedArmyId) return null;
  const army = campaign.armies[selectedArmyId];
  if (!army || army.factionId !== 'rome') return null;

  const destinations = getReachableDestinations(campaign, army);
  const otherRomeArmies = getArmiesInTerritory(campaign, army.territoryId).filter(
    (a) => a.factionId === 'rome' && a.id !== army.id,
  );
  const totalSoldiers = getArmyTotalSoldiers(army);
  const upkeep = army.units.reduce((s, u) => s + UNIT_BY_ID[u.typeId].upkeep, 0);

  return (
    <aside
      data-testid="army-panel"
      className="fixed right-4 bottom-4 z-20 w-[350px] max-w-[92vw] surface-warroom surface-bronze-frame rounded-sm p-4 flex flex-col gap-3"
    >
      <div className="flex items-center gap-3">
        <img
          src={army.general.portrait}
          alt={army.general.name}
          className="w-14 h-14 object-cover rounded-sm border-2 border-gold-400 shrink-0"
        />
        <div className="min-w-0 flex-1">
          <h3 className="font-display text-base font-bold text-gold-300 truncate">
            {army.name}
          </h3>
          <p className="text-xs text-marble-200 truncate">
            {ptBR.army.general}: {army.general.name} (Cmd. {army.general.commandSkill})
          </p>
          <p className="text-xs text-marble-300 mt-0.5">
            {totalSoldiers} {ptBR.army.soldiers} • {ptBR.army.movement}: {army.movementPoints}/{army.maxMovementPoints} • {upkeep} den./t.
          </p>
        </div>
      </div>

      {/* Unidades compactas */}
      <div className="flex flex-wrap gap-1.5 max-h-20 overflow-y-auto roman-scroll">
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
          <div className="flex flex-col gap-1.5">
            {destinations.map((dest) => {
              const tDef = TERRITORY_BY_ID[dest.territoryId];
              const owner = FACTION_BY_ID[campaign.territories[dest.territoryId].ownerId];
              return (
                <button
                  key={dest.territoryId}
                  type="button"
                  data-testid={`btn-move-to-${dest.territoryId}`}
                  onClick={() => moveArmy(army.id, dest.territoryId, dest.requiresWarDeclaration)}
                  className={`w-full px-3 py-2 rounded-sm text-left flex items-center justify-between text-xs border transition ${
                    dest.isEnemyAtWar
                      ? 'bg-imperial-900/90 border-gold-400 text-ivory-100 hover:bg-imperial-800'
                      : dest.requiresWarDeclaration
                        ? 'bg-bronze-900/90 border-imperial-600 text-gold-300 hover:bg-imperial-900'
                        : 'bg-warroom-900 border-bronze-600 text-marble-200 hover:border-gold-400'
                  }`}
                >
                  <span className="font-display font-bold flex items-center gap-1.5">
                    {!dest.isFriendly && <GladiusIcon size={14} />}
                    {tDef?.name ?? dest.territoryId}
                  </span>
                  <span className="font-serif text-[11px] opacity-90">
                    {dest.isFriendly
                      ? 'Reforçar'
                      : dest.isEnemyAtWar
                        ? `${owner.shortName} • Atacar`
                        : `${owner.shortName} • Guerra e Ataque`}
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
    </aside>
  );
}
