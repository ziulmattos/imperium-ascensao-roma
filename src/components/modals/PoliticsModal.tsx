import { ModalFrame } from './ModalFrame';
import { PortraitImage } from '@/components/icons/PortraitImage';
import { LaurelIcon, ScutumIcon, SenateIcon, TorchIcon } from '@/components/icons/RomanIcons';
import { RANKS, SENATE_MISSION_DEFS } from '@/core/dataRegistry';
import { getNextRank } from '@/politics/politicsSystem';
import { ptBR } from '@/localization/pt-BR';
import { useGameStore } from '@/store/gameStore';

export function PoliticsModal() {
  const campaign = useGameStore((s) => s.campaign);
  const setActiveModal = useGameStore((s) => s.setActiveModal);
  const politicsAction = useGameStore((s) => s.politicsAction);

  if (!campaign) return null;
  const p = campaign.politics;
  const currentRank = RANKS.find((r) => r.id === p.rankId) ?? RANKS[0];
  const nextRank = getNextRank(p.rankId);

  const indicators = [
    { key: 'prestigioMilitar', label: ptBR.politics.indicators.prestigioMilitar, val: p.prestigioMilitar, max: 200, bar: 'bg-gold-500' },
    { key: 'popularidade', label: ptBR.politics.indicators.popularidade, val: p.popularidade, max: 100, bar: 'bg-olive-500' },
    { key: 'influenciaSenado', label: ptBR.politics.indicators.influenciaSenado, val: p.influenciaSenado, max: 100, bar: 'bg-imperial-700' },
    { key: 'lealdadeTropas', label: ptBR.politics.indicators.lealdadeTropas, val: p.lealdadeTropas, max: 100, bar: 'bg-imperial-600' },
    { key: 'reputacaoDiplomatica', label: ptBR.politics.indicators.reputacaoDiplomatica, val: p.reputacaoDiplomatica, max: 100, bar: 'bg-sea-500' },
    { key: 'prosperidadeEconomica', label: ptBR.politics.indicators.prosperidadeEconomica, val: p.prosperidadeEconomica, max: 100, bar: 'bg-bronze-500' },
  ];

  return (
    <ModalFrame
      testId="modal-politics"
      title={ptBR.politics.title}
      subtitle={ptBR.politics.subtitle}
      onClose={() => setActiveModal('none')}
    >
      <div className="grid grid-cols-1 md:grid-cols-12 gap-5 mb-6">
        <div className="md:col-span-5 surface-parchment p-4 rounded-sm flex items-center gap-4">
          <PortraitImage
            src="./assets/images/portrait_senator_rome.jpg"
            alt="Senador da Cúria Romana"
            className="w-24 h-24 object-cover rounded-sm border-2 border-gold-600 shadow-md shrink-0"
          />
          <div className="min-w-0">
            <div className="text-[11px] font-display uppercase text-bronze-700">
              {ptBR.politics.currentRank}
            </div>
            <div className="font-display text-xl font-bold text-imperial-800 flex items-center gap-2 leading-tight mt-0.5">
              <LaurelIcon size={20} className="shrink-0 text-gold-600" />
              <span>{currentRank.label}</span>
            </div>
            {nextRank && (
              <p className="text-xs text-bronze-800 mt-1">
                {ptBR.politics.nextRank}: <strong>{nextRank.label}</strong> ({nextRank.minPrestige} prestígio)
              </p>
            )}
            <p className="text-xs text-olive-700 mt-1 font-semibold">
              Bônus: +{currentRank.moraleBonus} Moral • +{Math.round(currentRank.incomeBonus * 100)}% Renda
            </p>
          </div>
        </div>

        <div className="md:col-span-7 surface-parchment p-4 rounded-sm grid grid-cols-2 gap-x-4 gap-y-3">
          {indicators.map((ind) => (
            <div key={ind.key}>
              <div className="flex justify-between text-xs font-semibold text-warroom-950 mb-1">
                <span className="truncate">{ind.label}</span>
                <span className="shrink-0 ml-2">{ind.val}</span>
              </div>
              <div className="h-2 bg-marble-300 rounded-full overflow-hidden border border-bronze-600/50">
                <div
                  className={`h-full ${ind.bar}`}
                  style={{ width: `${Math.min(100, (ind.val / ind.max) * 100)}%` }}
                />
              </div>
            </div>
          ))}
        </div>
      </div>

      <h3 className="font-display text-sm uppercase font-bold text-bronze-900 mb-2">
        {ptBR.politics.actionsTitle}
      </h3>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3 mb-6">
        <button
          type="button"
          data-testid="btn-pol-games"
          disabled={p.usedActionsThisTurn.includes('hold_games')}
          onClick={() => politicsAction('hold_games')}
          className="btn-imperial py-3 px-4 rounded-sm text-xs font-bold uppercase flex flex-col items-center gap-1"
        >
          <span className="flex items-center gap-1.5 whitespace-nowrap">
            <TorchIcon size={14} />
            Promover Jogos Públicos
          </span>
          <span className="font-serif text-[11px] normal-case tracking-normal text-gold-300/95 font-semibold">
            Custo: 220 denários
          </span>
        </button>

        <button
          type="button"
          data-testid="btn-pol-speech"
          disabled={p.usedActionsThisTurn.includes('senate_speech')}
          onClick={() => politicsAction('senate_speech')}
          className="btn-bronze py-3 px-4 rounded-sm text-xs font-bold uppercase flex flex-col items-center gap-1"
        >
          <span className="flex items-center gap-1.5 whitespace-nowrap">
            <SenateIcon size={14} />
            Discursar no Senado
          </span>
          <span className="font-serif text-[11px] normal-case tracking-normal text-gold-300/90 font-semibold">
            Custo: 120 denários
          </span>
        </button>

        <button
          type="button"
          data-testid="btn-pol-legions"
          disabled={p.usedActionsThisTurn.includes('reward_legions')}
          onClick={() => politicsAction('reward_legions')}
          className="btn-gold py-3 px-4 rounded-sm text-xs font-bold uppercase flex flex-col items-center gap-1"
        >
          <span className="flex items-center gap-1.5 whitespace-nowrap">
            <ScutumIcon size={14} />
            Premiar as Legiões
          </span>
          <span className="font-serif text-[11px] normal-case tracking-normal text-warroom-950/85 font-semibold">
            Custo: 260 denários
          </span>
        </button>
      </div>

      <h3 className="font-display text-sm uppercase font-bold text-bronze-900 mb-2">
        {ptBR.politics.missionsTitle}
      </h3>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        {p.missions.map((ms) => {
          const def = SENATE_MISSION_DEFS.find((d) => d.id === ms.id);
          if (!def) return null;
          return (
            <div
              key={ms.id}
              className={`surface-parchment p-3.5 rounded-sm border ${
                ms.completed ? 'border-olive-700 bg-olive-400/15' : 'border-bronze-500'
              }`}
            >
              <div className="flex items-center justify-between gap-2 mb-1">
                <span className="font-display text-sm font-bold text-warroom-950">
                  {def.title}
                </span>
                <span
                  className={`text-[10px] font-display uppercase font-bold px-2 py-0.5 rounded-sm whitespace-nowrap shrink-0 border ${
                    ms.completed
                      ? 'bg-olive-700 text-ivory-100 border-olive-400'
                      : 'bg-warroom-900 text-gold-300 border-bronze-600'
                  }`}
                >
                  {ms.completed ? ptBR.politics.completed : ptBR.politics.active}
                </span>
              </div>
              <p className="text-xs text-bronze-900 leading-snug mb-1.5">{def.description}</p>
              <div className="text-[11px] font-semibold text-imperial-800">
                {ptBR.politics.reward}: +{def.rewardTreasury} den. • +{def.rewardPrestige} prestígio • +{def.rewardSenate} Senado
              </div>
            </div>
          );
        })}
      </div>
    </ModalFrame>
  );
}
