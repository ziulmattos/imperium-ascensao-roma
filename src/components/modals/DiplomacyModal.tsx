import { ModalFrame } from './ModalFrame';
import { FACTION_BY_ID } from '@/core/dataRegistry';
import { getFactionTotalPower } from '@/military/militarySystem';
import type { DiplomaticActionType } from '@/diplomacy/diplomacySystem';
import type { FactionId } from '@/core/types';
import { ptBR } from '@/localization/pt-BR';
import { useGameStore } from '@/store/gameStore';

const RIVAL_FACTIONS: FactionId[] = ['carthage', 'gaul'];

const ACTION_LIST: Array<{ id: DiplomaticActionType; label: string; warOnly?: boolean; peaceOnly?: boolean }> = [
  { id: 'declareWar', label: ptBR.diplomacy.actions.declareWar, peaceOnly: true },
  { id: 'proposePeace', label: ptBR.diplomacy.actions.proposePeace, warOnly: true },
  { id: 'formAlliance', label: ptBR.diplomacy.actions.formAlliance, peaceOnly: true },
  { id: 'tradeAgreement', label: ptBR.diplomacy.actions.tradeAgreement, peaceOnly: true },
  { id: 'militaryAccess', label: ptBR.diplomacy.actions.militaryAccess, peaceOnly: true },
  { id: 'sendGift', label: ptBR.diplomacy.actions.sendGift },
  { id: 'demandTribute', label: ptBR.diplomacy.actions.demandTribute },
  { id: 'proposeVassal', label: ptBR.diplomacy.actions.proposeVassal },
];

export function DiplomacyModal() {
  const campaign = useGameStore((s) => s.campaign);
  const setActiveModal = useGameStore((s) => s.setActiveModal);
  const diplomacyAction = useGameStore((s) => s.diplomacyAction);

  if (!campaign) return null;
  const romePower = Math.max(1, getFactionTotalPower(campaign, 'rome'));

  return (
    <ModalFrame
      testId="modal-diplomacy"
      title={ptBR.diplomacy.title}
      subtitle={ptBR.diplomacy.subtitle}
      onClose={() => setActiveModal('none')}
      maxWidthClass="max-w-5xl"
    >
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {RIVAL_FACTIONS.map((fId) => {
          const def = FACTION_BY_ID[fId];
          const rel = campaign.factions.rome.relations[fId];
          const rivalPower = Math.max(1, getFactionTotalPower(campaign, fId));
          const ratioPct = Math.round((romePower / rivalPower) * 100);
          const territoriesOwned = Object.values(campaign.territories).filter(
            (t) => t.ownerId === fId,
          ).length;

          const statusLabel =
            rel.status === 'guerra'
              ? ptBR.hud.warStatus
              : rel.status === 'alianca'
                ? ptBR.hud.allyStatus
                : ptBR.hud.peaceStatus;

          return (
            <div
              key={fId}
              data-testid={`diplomacy-card-${fId}`}
              className="surface-parchment rounded-sm overflow-hidden flex flex-col border-2 border-bronze-700"
            >
              <div
                className="p-4 text-ivory-100 flex items-center gap-4 border-b border-gold-500/60"
                style={{ background: `linear-gradient(135deg, ${def.color} 0%, #1E1813 100%)` }}
              >
                <img
                  src={def.ruler.portrait}
                  alt={def.ruler.name}
                  className="w-20 h-20 object-cover rounded-sm border-2 border-gold-400 shrink-0"
                />
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="font-display text-base font-bold text-gold-300 leading-tight">
                      {def.name}
                    </h3>
                    <span
                      className={`px-2 py-0.5 text-[10px] font-display uppercase font-bold rounded-sm whitespace-nowrap shrink-0 ${
                        rel.status === 'guerra'
                          ? 'bg-imperial-700 text-ivory-100'
                          : rel.status === 'alianca'
                            ? 'bg-olive-700 text-ivory-100'
                            : 'bg-bronze-800 text-gold-300'
                      }`}
                    >
                      {statusLabel}
                    </span>
                  </div>
                  <div className="text-sm font-semibold text-ivory-100 mt-0.5">
                    {def.ruler.name} — {def.ruler.title}
                  </div>
                  <div className="text-xs text-marble-200 mt-0.5">
                    {ptBR.diplomacy.personality}: {def.ruler.personality} • {territoriesOwned} províncias
                  </div>
                </div>
              </div>

              <div className="p-4 flex flex-col gap-3 flex-1">
                <p className="text-xs italic text-bronze-900 leading-snug">
                  “{rel.lastResponse}”
                </p>

                <div className="grid grid-cols-2 gap-2 text-xs">
                  <div className="p-2 bg-ivory-100 border border-bronze-400 rounded-sm">
                    <span className="font-display uppercase text-[10px] text-bronze-700 block">
                      {ptBR.diplomacy.relation}
                    </span>
                    <span className="font-bold text-base text-warroom-950">{rel.score} / 100</span>
                  </div>
                  <div className="p-2 bg-ivory-100 border border-bronze-400 rounded-sm">
                    <span className="font-display uppercase text-[10px] text-bronze-700 block">
                      {ptBR.diplomacy.strength} (Roma/Rival)
                    </span>
                    <span className="font-bold text-base text-warroom-950">{ratioPct}%</span>
                  </div>
                </div>

                <div className="flex flex-wrap gap-1.5 text-[11px]">
                  {rel.tradeAgreement && (
                    <span className="px-2 py-0.5 bg-olive-700/15 border border-olive-700 text-olive-900 rounded-sm font-semibold">
                      {ptBR.diplomacy.tradeAgreement}
                    </span>
                  )}
                  {rel.militaryAccess && (
                    <span className="px-2 py-0.5 bg-sea-500/15 border border-sea-700 text-sea-900 rounded-sm font-semibold">
                      {ptBR.diplomacy.militaryAccess}
                    </span>
                  )}
                  {rel.tributeFromTarget > 0 && (
                    <span className="px-2 py-0.5 bg-gold-500/25 border border-gold-700 text-warroom-950 rounded-sm font-semibold">
                      Tributo: +{rel.tributeFromTarget} den./t.
                    </span>
                  )}
                </div>

                <div className="grid grid-cols-2 gap-1.5 mt-auto pt-2 border-t border-bronze-400/50">
                  {ACTION_LIST.map((act) => {
                    const disabled =
                      (act.warOnly && rel.status !== 'guerra') ||
                      (act.peaceOnly && rel.status === 'guerra');
                    return (
                      <button
                        key={act.id}
                        type="button"
                        data-testid={`btn-diplo-${fId}-${act.id}`}
                        disabled={disabled}
                        onClick={() => diplomacyAction(fId, act.id)}
                        className={`px-2 py-1.5 text-[11px] font-display font-bold rounded-sm border transition ${
                          act.id === 'declareWar'
                            ? 'bg-imperial-800 text-ivory-100 border-gold-400 hover:bg-imperial-700'
                            : 'bg-ivory-100 text-warroom-950 border-bronze-600 hover:bg-warroom-900 hover:text-gold-300'
                        } disabled:opacity-35`}
                      >
                        {act.label}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </ModalFrame>
  );
}
