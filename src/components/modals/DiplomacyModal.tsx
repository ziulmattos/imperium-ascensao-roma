import { ModalFrame } from './ModalFrame';
import {
  CrossedSwordsIcon,
  FlagIcon,
  HandshakeIcon,
  LaurelIcon,
  PeaceOliveIcon,
  ScrollIcon,
  TributeCoinIcon,
  CrownIcon,
} from '@/components/icons/RomanIcons';
import { FACTION_BY_ID } from '@/core/dataRegistry';
import { getFactionTotalPower } from '@/military/militarySystem';
import type { DiplomaticActionType } from '@/diplomacy/diplomacySystem';
import type { FactionId } from '@/core/types';
import { ptBR } from '@/localization/pt-BR';
import { useGameStore } from '@/store/gameStore';

const RIVAL_FACTIONS: FactionId[] = ['carthage', 'gaul'];

const ACTION_LIST: Array<{
  id: DiplomaticActionType;
  label: string;
  icon: React.ReactNode;
  warOnly?: boolean;
  peaceOnly?: boolean;
}> = [
  { id: 'declareWar', label: ptBR.diplomacy.actions.declareWar, icon: <CrossedSwordsIcon size={13} />, peaceOnly: true },
  { id: 'proposePeace', label: ptBR.diplomacy.actions.proposePeace, icon: <PeaceOliveIcon size={13} />, warOnly: true },
  { id: 'formAlliance', label: ptBR.diplomacy.actions.formAlliance, icon: <HandshakeIcon size={13} />, peaceOnly: true },
  { id: 'tradeAgreement', label: ptBR.diplomacy.actions.tradeAgreement, icon: <TributeCoinIcon size={13} />, peaceOnly: true },
  { id: 'militaryAccess', label: ptBR.diplomacy.actions.militaryAccess, icon: <FlagIcon size={13} />, peaceOnly: true },
  { id: 'sendGift', label: ptBR.diplomacy.actions.sendGift, icon: <LaurelIcon size={13} /> },
  { id: 'demandTribute', label: ptBR.diplomacy.actions.demandTribute, icon: <ScrollIcon size={13} /> },
  { id: 'proposeVassal', label: ptBR.diplomacy.actions.proposeVassal, icon: <CrownIcon size={13} /> },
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
          const romeShare = Math.max(8, Math.min(92, (romePower / (romePower + rivalPower)) * 100));
          const relationPos = Math.max(0, Math.min(100, (rel.score + 100) / 2));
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
                className="p-4 text-ivory-100 flex items-center gap-4 border-b border-gold-500/70"
                style={{ background: `linear-gradient(135deg, ${def.color} 0%, #1B140E 100%)` }}
              >
                <img
                  src={def.ruler.portrait}
                  alt={def.ruler.name}
                  className="w-20 h-20 object-cover rounded-sm border-2 border-gold-400 shadow-md shrink-0"
                />
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="font-display text-base font-bold text-gold-300 leading-tight">
                      {def.name}
                    </h3>
                    <span
                      className={`px-2 py-0.5 text-[10px] font-display uppercase font-bold rounded-sm whitespace-nowrap shrink-0 border border-gold-400/50 ${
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
                <p className="text-xs italic text-bronze-900 leading-snug bg-ivory-100/55 px-3 py-2 border-l-2 border-gold-600 rounded-r-sm">
                  “{rel.lastResponse}”
                </p>

                {/* Medidores visuais: Relação bipolar e Força Relativa */}
                <div className="grid grid-cols-2 gap-2.5 text-xs">
                  <div className="p-2.5 bg-ivory-100/90 border border-bronze-500 rounded-sm">
                    <div className="flex justify-between items-baseline mb-1">
                      <span className="font-display uppercase text-[10px] text-bronze-800 font-bold">
                        {ptBR.diplomacy.relation}
                      </span>
                      <span
                        className={`font-bold text-sm ${
                          rel.score < -20
                            ? 'text-imperial-800'
                            : rel.score > 20
                              ? 'text-olive-700'
                              : 'text-bronze-900'
                        }`}
                      >
                        {rel.score > 0 ? `+${rel.score}` : rel.score}
                      </span>
                    </div>
                    <div className="relative h-2 bg-gradient-to-r from-imperial-700 via-gold-400 to-olive-700 rounded-full border border-bronze-700/60">
                      <div
                        className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 w-2.5 h-3.5 bg-warroom-950 border border-gold-300 rounded-[2px]"
                        style={{ left: `${relationPos}%` }}
                      />
                    </div>
                  </div>

                  <div className="p-2.5 bg-ivory-100/90 border border-bronze-500 rounded-sm">
                    <div className="flex justify-between items-baseline mb-1">
                      <span className="font-display uppercase text-[10px] text-bronze-800 font-bold">
                        {ptBR.diplomacy.strength}
                      </span>
                      <span className="font-bold text-sm text-warroom-950">{ratioPct}%</span>
                    </div>
                    <div className="h-2 rounded-full overflow-hidden border border-bronze-700/60 flex bg-warroom-900">
                      <div className="h-full bg-imperial-700" style={{ width: `${romeShare}%` }} />
                      <div className="h-full flex-1" style={{ backgroundColor: def.color }} />
                    </div>
                  </div>
                </div>

                <div className="flex flex-wrap gap-1.5 text-[11px] min-h-[22px]">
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

                <div className="grid grid-cols-2 gap-1.5 mt-auto pt-2.5 border-t border-bronze-500/50">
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
                        className={`px-2.5 py-2 text-[10px] font-display font-bold rounded-sm border flex items-center justify-center gap-1.5 transition ${
                          disabled
                            ? 'bg-marble-300/60 text-bronze-700/65 border-bronze-400/50 opacity-75'
                            : act.id === 'declareWar'
                              ? 'bg-imperial-800 text-ivory-100 border-gold-400 hover:bg-imperial-700'
                              : 'bg-ivory-100/95 text-warroom-950 border-bronze-600 hover:bg-warroom-900 hover:text-gold-300'
                        }`}
                      >
                        <span className="shrink-0">{act.icon}</span>
                        <span className="truncate">{act.label}</span>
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
