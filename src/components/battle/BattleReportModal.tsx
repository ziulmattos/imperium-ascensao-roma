import { useEffect, useState } from 'react';
import { CrownIcon, RevoltIcon } from '@/components/icons/RomanIcons';
import { formatText, ptBR } from '@/localization/pt-BR';
import { useGameStore } from '@/store/gameStore';

export function BattleReportModal() {
  const result = useGameStore((s) => s.lastBattleResult);
  const concludeBattleAndReturn = useGameStore((s) => s.concludeBattleAndReturn);
  const [bannerError, setBannerError] = useState(false);

  useEffect(() => {
    setBannerError(false);
  }, [result?.battleId]);

  if (!result) return null;

  const outcomeLine = result.territoryConquered
    ? formatText(ptBR.battle.territoryCaptured, { name: result.territoryName })
    : result.territoryLost
      ? formatText(ptBR.battle.territoryLost, { name: result.territoryName })
      : result.playerWon
        ? formatText(ptBR.battle.territoryDefended, { name: result.territoryName })
        : formatText(ptBR.battle.attackRepulsed, { name: result.territoryName });

  const bannerImg = result.playerWon
    ? './assets/images/victory_triumph.jpg'
    : './assets/images/defeat_ruins.jpg';

  return (
    <div
      data-testid="modal-battle-report"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-warroom-950/82 backdrop-blur-[2px]"
    >
      <div className="max-w-2xl w-full surface-marble surface-bronze-frame roman-ornate-frame rounded-sm overflow-hidden">
        <div className="relative px-6 py-7 text-center border-b-2 border-gold-500 overflow-hidden bg-gradient-to-b from-imperial-950 via-warroom-950 to-bronze-950">
          {!bannerError && (
            <img
              src={bannerImg}
              alt={result.playerWon ? 'Triunfo Romano' : 'Ruínas após a batalha'}
              onError={() => setBannerError(true)}
              className="absolute inset-0 w-full h-full object-cover opacity-55"
            />
          )}
          <div className="absolute inset-0 bg-gradient-to-b from-warroom-950/45 via-warroom-950/65 to-warroom-950/85" />
          <div className="relative z-10">
            <div className="w-14 h-14 mx-auto rounded-full wax-seal flex items-center justify-center text-gold-300 mb-2">
              {result.playerWon ? <CrownIcon size={30} /> : <RevoltIcon size={30} />}
            </div>
            <h2 className="font-display text-3xl font-black uppercase tracking-widest text-gold-300">
              {result.playerWon ? ptBR.battle.victory : ptBR.battle.defeat}
            </h2>
            <p className="text-sm mt-1 text-ivory-100">{outcomeLine}</p>
          </div>
        </div>

        <div className="p-6 relative z-10">
          <div className="grid grid-cols-2 gap-4 mb-5">
            <div className="surface-parchment p-4 rounded-sm border-t-4 border-t-imperial-700">
              <h3 className="font-display text-xs uppercase font-bold text-imperial-800 mb-2">
                Legiões de Roma
              </h3>
              <p className="text-sm text-warroom-950">
                {ptBR.battle.survivors}: <strong>{result.playerSurvivors}</strong>
              </p>
              <p className="text-sm text-imperial-800">
                {ptBR.battle.losses}: <strong>{result.playerLosses}</strong>
              </p>
            </div>

            <div className="surface-parchment p-4 rounded-sm border-t-4 border-t-bronze-700">
              <h3 className="font-display text-xs uppercase font-bold text-bronze-900 mb-2">
                Forças Inimigas
              </h3>
              <p className="text-sm text-warroom-950">
                {ptBR.battle.survivors}: <strong>{result.enemySurvivors}</strong>
              </p>
              <p className="text-sm text-imperial-800">
                {ptBR.battle.losses}: <strong>{result.enemyLosses}</strong>
              </p>
            </div>
          </div>

          <div className="surface-parchment p-4 rounded-sm flex flex-wrap justify-between gap-3 text-sm mb-6">
            <span>
              {ptBR.battle.xpGained}: <strong>+{result.xpGained}</strong>
            </span>
            <span>
              {ptBR.battle.lootCaptured}: <strong>+{result.lootCaptured} den.</strong>
            </span>
            <span>
              Duração: <strong>{result.durationSeconds}s</strong>
            </span>
          </div>

          <div className="flex justify-center">
            <button
              type="button"
              data-testid="btn-return-to-map"
              onClick={concludeBattleAndReturn}
              className="btn-imperial px-8 py-3 text-sm font-bold uppercase rounded-sm"
            >
              {ptBR.battle.returnToMap}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
