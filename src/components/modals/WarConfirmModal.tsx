import { ModalFrame } from './ModalFrame';
import { PortraitImage } from '@/components/icons/PortraitImage';
import { CrossedSwordsIcon, GladiusIcon } from '@/components/icons/RomanIcons';
import { FACTION_BY_ID, TERRITORY_BY_ID } from '@/core/dataRegistry';
import { computeVisibilityMap } from '@/campaign/fogOfWar';
import { getArmiesInTerritory, getArmyTotalSoldiers } from '@/military/militarySystem';
import { useGameStore } from '@/store/gameStore';

export function WarConfirmModal() {
  const campaign = useGameStore((s) => s.campaign);
  const pending = useGameStore((s) => s.pendingWarConfirmation);
  const confirmWarAndMove = useGameStore((s) => s.confirmWarAndMove);
  const cancelWarConfirmation = useGameStore((s) => s.cancelWarConfirmation);

  if (!campaign || !pending) return null;

  const army = campaign.armies[pending.armyId];
  const targetDef = TERRITORY_BY_ID[pending.targetTerritoryId];
  const targetState = campaign.territories[pending.targetTerritoryId];
  const rivalDef = FACTION_BY_ID[pending.targetFactionId];
  const rel = campaign.factions.rome.relations[pending.targetFactionId];

  if (!army || !targetDef || !targetState || !rivalDef || !rel) return null;

  const playerSoldiers = getArmyTotalSoldiers(army);
  const visible = computeVisibilityMap(campaign, 'rome')[pending.targetTerritoryId] === 'visible';
  const enemyArmies = getArmiesInTerritory(campaign, pending.targetTerritoryId).filter(
    (a) => a.factionId === pending.targetFactionId,
  );
  const enemyArmySoldiers = enemyArmies.reduce((sum, a) => sum + getArmyTotalSoldiers(a), 0);
  const estGarrison = Math.max(60, Math.min(150, Math.round(targetState.garrisonPower * 0.65)));
  const totalEnemyEst = enemyArmySoldiers + estGarrison;
  const armyLabel = enemyArmies.length === 1 ? '1 exército' : `${enemyArmies.length} exércitos`;

  return (
    <ModalFrame
      testId="modal-war-confirm"
      title="Ultimato de Guerra"
      subtitle={`Invasão de ${targetDef.name} — ${rivalDef.name}`}
      onClose={cancelWarConfirmation}
      maxWidthClass="max-w-xl"
      footer={
        <div className="flex items-center justify-end gap-3">
          <button
            type="button"
            data-testid="btn-cancel-war"
            onClick={cancelWarConfirmation}
            className="btn-bronze px-5 py-2 text-xs font-bold uppercase rounded-sm"
          >
            Cancelar
          </button>
          <button
            type="button"
            data-testid="btn-confirm-war"
            onClick={confirmWarAndMove}
            className="btn-imperial px-6 py-2 text-xs font-bold uppercase rounded-sm flex items-center gap-2"
          >
            <GladiusIcon size={15} />
            Declarar Guerra e Atacar
          </button>
        </div>
      }
    >
      <div
        className="flex items-center gap-4 p-4 rounded-sm mb-4 text-ivory-100 border-2 border-gold-500/70"
        style={{ background: `linear-gradient(135deg, ${rivalDef.color} 0%, #1C140E 100%)` }}
      >
        <PortraitImage
          src={rivalDef.ruler.portrait}
          alt={rivalDef.ruler.name}
          fallbackBg={`linear-gradient(135deg, ${rivalDef.color} 0%, #1C140E 100%)`}
          className="w-16 h-16 object-cover rounded-sm border-2 border-gold-400 shrink-0 shadow-md"
        />
        <div className="min-w-0">
          <div className="font-display text-base font-bold text-gold-300">
            {rivalDef.name}
          </div>
          <div className="text-sm text-ivory-100 font-semibold">
            {rivalDef.ruler.name} — {rivalDef.ruler.title}
          </div>
          <div className="text-xs text-marble-200 mt-0.5">
            Estado atual: <strong>{rel.status === 'alianca' ? 'Aliança' : 'Paz'}</strong> (Relação {rel.score > 0 ? `+${rel.score}` : rel.score})
          </div>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3 mb-4">
        <div className="surface-parchment p-3.5 rounded-sm text-center border-t-4 border-t-imperial-700">
          <div className="font-display text-[10px] uppercase text-bronze-700 font-bold">Sua Legião</div>
          <div className="font-serif text-2xl font-bold text-imperial-800 mt-0.5">
            {playerSoldiers} sold.
          </div>
          <div className="text-[11px] text-bronze-800 truncate">{army.name}</div>
        </div>
        <div
          className="surface-parchment p-3.5 rounded-sm text-center border-t-4"
          style={{ borderTopColor: rivalDef.color }}
        >
          <div className="font-display text-[10px] uppercase text-bronze-700 font-bold">Força Estimada Rival</div>
          <div
            className="font-serif text-2xl font-bold mt-0.5"
            style={{ color: rivalDef.color }}
          >
            {visible ? `~${totalEnemyEst} sold.` : 'Desconhecida'}
          </div>
          <div className="text-[11px] text-bronze-800">
            {visible
              ? `${armyLabel} + guarnição`
              : 'Sob névoa de guerra'}
          </div>
        </div>
      </div>

      <div className="p-3.5 bg-imperial-900/12 border-2 border-imperial-700 rounded-sm text-sm text-warroom-950 space-y-1.5">
        <div className="flex items-center gap-2 font-display text-xs uppercase font-bold text-imperial-800">
          <CrossedSwordsIcon size={15} />
          Consequências do Ultimato
        </div>
        <ul className="text-xs list-disc pl-5 space-y-1">
          <li>
            Esta ação iniciará imediatamente uma <strong>guerra</strong> contra {rivalDef.name}.
          </li>
          {rel.tradeAgreement && (
            <li>
              O <strong>Acordo Comercial</strong> ativo será cancelado, reduzindo a receita comercial.
            </li>
          )}
          <li>
            Penalidade de <strong>-8 Reputação Diplomática</strong> por invasão direta sem aviso prévio.
          </li>
        </ul>
      </div>
    </ModalFrame>
  );
}
