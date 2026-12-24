import { AquilaIcon, CrownIcon, LaurelIcon, RevoltIcon } from '@/components/icons/RomanIcons';
import { BALANCE, RANKS } from '@/core/dataRegistry';
import { countRomeTerritories } from '@/engine/victoryEngine';
import { ptBR } from '@/localization/pt-BR';
import { useGameStore } from '@/store/gameStore';

export function EndGameScreen() {
  const campaign = useGameStore((s) => s.campaign);
  const setScreen = useGameStore((s) => s.setScreen);

  if (!campaign || !campaign.outcome) return null;
  const isVictory = campaign.outcome.status === 'victory';
  const rank = RANKS.find((r) => r.id === campaign.politics.rankId) ?? RANKS[0];
  const romeCount = countRomeTerritories(campaign);

  return (
    <div
      data-testid="endgame-screen"
      className="relative w-full h-full flex items-center justify-center p-6 overflow-hidden"
    >
      <img
        src={isVictory ? './assets/images/victory_triumph.jpg' : './assets/images/defeat_ruins.jpg'}
        alt={isVictory ? 'Triunfo de Roma' : 'Derrota de Roma'}
        className="absolute inset-0 w-full h-full object-cover opacity-55"
      />
      <div className="absolute inset-0 bg-warroom-950/65" />
      <div className="sun-dust-layer absolute inset-0" />

      <div className="relative z-10 max-w-2xl w-full surface-warroom surface-bronze-frame roman-ornate-frame rounded-sm p-10 text-center">
        <div
          className={`w-20 h-20 mx-auto rounded-full flex items-center justify-center mb-5 relative z-10 ${
            isVictory ? 'bg-gold-500 text-warroom-950 border-2 border-ivory-100' : 'wax-seal text-ivory-100'
          }`}
        >
          {isVictory ? <CrownIcon size={40} /> : <RevoltIcon size={40} />}
        </div>

        <h1 className="font-display text-4xl font-black uppercase tracking-[0.14em] text-gold-300 mb-2 relative z-10">
          {isVictory ? ptBR.endgame.victoryTitle : ptBR.endgame.defeatTitle}
        </h1>
        <p className="font-display text-sm uppercase tracking-[0.18em] text-marble-300 mb-4 relative z-10">
          {isVictory ? ptBR.endgame.victorySubtitle : ptBR.endgame.defeatSubtitle}
        </p>
        <div className="roman-divider mb-5 relative z-10" />
        <p className="text-lg text-marble-200 leading-relaxed mb-7 relative z-10">
          {campaign.outcome.summary}
        </p>

        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 mb-8 text-left relative z-10">
          <StatBox label={ptBR.endgame.stats.turns} value={String(campaign.turn)} />
          <StatBox label={ptBR.endgame.stats.territories} value={`${romeCount}/${BALANCE.victory.totalTerritories}`} />
          <StatBox label={ptBR.endgame.stats.rank} value={rank.label} />
          <StatBox label={ptBR.endgame.stats.battlesWon} value={String(campaign.stats.battlesWon)} />
          <StatBox label={ptBR.endgame.stats.battlesLost} value={String(campaign.stats.battlesLost)} />
          <StatBox label={ptBR.endgame.stats.treasury} value={`${campaign.factions.rome.treasury} den.`} />
        </div>

        <div className="flex flex-wrap items-center justify-center gap-4 relative z-10">
          <button
            type="button"
            data-testid="btn-endgame-new"
            onClick={() => setScreen('new_campaign')}
            className="btn-imperial px-7 py-3 rounded-sm text-sm font-bold uppercase flex items-center gap-2"
          >
            <LaurelIcon size={18} />
            {ptBR.endgame.playAgain}
          </button>
          <button
            type="button"
            data-testid="btn-endgame-menu"
            onClick={() => setScreen('menu')}
            className="btn-bronze px-7 py-3 rounded-sm text-sm font-bold uppercase flex items-center gap-2"
          >
            <AquilaIcon size={18} />
            {ptBR.endgame.returnMenu}
          </button>
        </div>
      </div>
    </div>
  );
}

function StatBox({ label, value }: { label: string; value: string }) {
  return (
    <div className="bg-warroom-900/90 border border-bronze-700 rounded-sm p-3">
      <div className="font-display text-[11px] uppercase text-gold-400 tracking-wider">{label}</div>
      <div className="font-serif text-xl font-bold text-ivory-100 mt-0.5">{value}</div>
    </div>
  );
}
