import { computeVisibilityMap } from '@/campaign/fogOfWar';
import { FACTION_BY_ID, TERRITORY_BY_ID } from '@/core/dataRegistry';
import { getArmiesInTerritory, getArmyTotalSoldiers } from '@/military/militarySystem';
import { ptBR } from '@/localization/pt-BR';
import { useGameStore } from '@/store/gameStore';

export function MapTooltip() {
  const campaign = useGameStore((s) => s.campaign);
  const hoveredTerritoryId = useGameStore((s) => s.hoveredTerritoryId);
  const hoverScreenPos = useGameStore((s) => s.hoverScreenPos);
  const activeModal = useGameStore((s) => s.activeModal);

  if (!campaign || !hoveredTerritoryId || activeModal !== 'none') return null;
  const def = TERRITORY_BY_ID[hoveredTerritoryId];
  const state = campaign.territories[hoveredTerritoryId];
  if (!def || !state) return null;

  const owner = FACTION_BY_ID[state.ownerId];
  const visibility = computeVisibilityMap(campaign, 'rome')[hoveredTerritoryId];
  const armies = getArmiesInTerritory(campaign, hoveredTerritoryId);
  const totalSoldiers = armies.reduce((sum, a) => sum + getArmyTotalSoldiers(a), 0);

  const left = Math.min(window.innerWidth - 260, Math.max(16, hoverScreenPos.x + 18));
  const top = Math.min(window.innerHeight - 150, Math.max(76, hoverScreenPos.y + 18));

  return (
    <div
      className="fixed z-30 pointer-events-none w-60 surface-parchment rounded-sm p-3 text-xs"
      style={{ left, top }}
    >
      <div className="font-display text-sm font-bold text-warroom-950">
        {def.name}
        {def.capitalCityName ? ` (${def.capitalCityName})` : ''}
      </div>
      <div className="text-[11px] font-semibold mb-1.5" style={{ color: owner.color }}>
        {owner.name} • {ptBR.terrains[def.terrain]}
      </div>
      {visibility === 'shrouded' && state.ownerId !== 'rome' ? (
        <p className="text-[11px] italic text-bronze-800">{ptBR.hud.fogTooltip}</p>
      ) : (
        <div className="grid grid-cols-2 gap-x-2 gap-y-0.5 text-[11px] text-warroom-900">
          <span>Pop.: {state.population.toLocaleString('pt-BR')}</span>
          <span>Riqueza: {state.wealth}</span>
          <span>Lealdade: {state.loyalty}%</span>
          <span>Guarn.: {state.garrisonPower}</span>
          {totalSoldiers > 0 && (
            <span className="col-span-2 font-bold text-imperial-800 mt-0.5">
              Forças presentes: {totalSoldiers} soldados
            </span>
          )}
        </div>
      )}
    </div>
  );
}
