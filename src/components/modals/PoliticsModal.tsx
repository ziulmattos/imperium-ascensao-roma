import { ModalFrame } from './ModalFrame';
import { LaurelIcon } from '@/components/icons/RomanIcons';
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
    { key: 'prestigioMilitar', label: ptBR.politics.indicators.prestigioMilitar, val: p.prestigioMilitar, max: 200 },
    { key: 'popularidade', label: ptBR.politics.indicators.popularidade, val: p.popularidade, max: 100 },
    { key: 'influenciaSenado', label: ptBR.politics.indicators.influenciaSenado, val: p.influenciaSenado, max: 100 },
    { key: 'lealdadeTropas', label: ptBR.politics.indicators.lealdadeTropas, val: p.lealdadeTropas, max: 100 },
    { key: 'reputacaoDiplomatica', label: ptBR.politics.indicators.reputacaoDiplomatica, val: p.reputacaoDiplomatica, max: 100 },
    { key: 'prosperidadeEconomica', label: ptBR.politics.indicators.prosperidadeEconomica, val: p.prosperidadeEconomica, max: 100 },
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
          <img
            src="./assets/images/portrait_senator_rome.jpg"
            alt="Senador da Cúria Romana"
            className="w-24 h-24 object-cover rounded-sm border-2 border-bronze-700 shrink-0"
          />
          <div>
            <div className="text-[11px] font-display uppercase text-bronze-700">
              {ptBR.politics.currentRank}
            </div>
            <div className="font-display text-2xl font-bold text-imperial-800 flex items-center gap-1.5">
              <LaurelIcon size={20} />
              {currentRank.label}
            </div>
            {nextRank && (
              <p className="text-xs text-bronze-800 mt-1">
                {ptBR.politics.nextRank}: <strong>{nextRank.label}</strong> ({nextRank.minPrestige} prestígio)
              </p>
            )}
            <p className="text-xs text-olive-700 mt-1 font-semibold">
              Bônus ativos: +{currentRank.moraleBonus} Moral • +{Math.round(currentRank.incomeBonus * 100)}% Renda
            </p>
          </div>
        </div>

        <div className="md:col-span-7 surface-parchment p-4 rounded-sm grid grid-cols-2 gap-3">
          {indicators.map((ind) => (
            <div key={ind.key}>
              <div className="flex justify-between text-xs font-semibold text-warroom-950 mb-1">
                <span>{ind.label}</span>
                <span>{ind.val}</span>
              </div>
              <div className="h-2 bg-marble-300 rounded-full overflow-hidden border border-bronze-500/60">
                <div
                  className="h-full bg-imperial-700"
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
      <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5 mb-6">
        <button
          type="button"
          data-testid="btn-pol-games"
          disabled={p.usedActionsThisTurn.includes('hold_games')}
          onClick={() => politicsAction('hold_games')}
          className="btn-imperial py-2.5 px-3 rounded-sm text-xs font-bold uppercase"
        >
          {ptBR.politics.holdGames}
        </button>
        <button
          type="button"
          data-testid="btn-pol-speech"
          disabled={p.usedActionsThisTurn.includes('senate_speech')}
          onClick={() => politicsAction('senate_speech')}
          className="btn-bronze py-2.5 px-3 rounded-sm text-xs font-bold uppercase"
        >
          {ptBR.politics.senateSpeech}
        </button>
        <button
          type="button"
          data-testid="btn-pol-legions"
          disabled={p.usedActionsThisTurn.includes('reward_legions')}
          onClick={() => politicsAction('reward_legions')}
          className="btn-gold py-2.5 px-3 rounded-sm text-xs font-bold uppercase"
        >
          {ptBR.politics.rewardLegions}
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
              <div className="flex items-center justify-between mb-1">
                <span className="font-display text-sm font-bold text-warroom-950">
                  {def.title}
                </span>
                <span
                  className={`text-[10px] font-display uppercase font-bold px-2 py-0.5 rounded-sm ${
                    ms.completed ? 'bg-olive-700 text-ivory-100' : 'bg-bronze-800 text-gold-300'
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
