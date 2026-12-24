import { useState } from 'react';
import { PortraitImage } from '@/components/icons/PortraitImage';
import { AquilaIcon, CrownIcon, LaurelIcon, ScutumIcon } from '@/components/icons/RomanIcons';
import { DIFFICULTY_BY_ID } from '@/core/dataRegistry';
import type { DifficultyId } from '@/core/types';
import { ptBR } from '@/localization/pt-BR';
import { useGameStore } from '@/store/gameStore';

const DIFFICULTIES: DifficultyId[] = ['recruta', 'legado', 'consul'];

function DifficultyMedallion({ id, active }: { id: DifficultyId; active: boolean }) {
  return (
    <div
      className={`w-11 h-11 rounded-full flex items-center justify-center shrink-0 border-2 ${
        active
          ? 'bg-gold-500/20 border-gold-300 text-gold-300'
          : 'bg-bronze-900/10 border-bronze-600 text-bronze-800'
      }`}
    >
      {id === 'recruta' ? (
        <ScutumIcon size={21} />
      ) : id === 'legado' ? (
        <LaurelIcon size={21} />
      ) : (
        <CrownIcon size={21} />
      )}
    </div>
  );
}

export function NewCampaignScreen() {
  const [commanderName, setCommanderName] = useState<string>(ptBR.menu.commanderDefault);
  const [difficulty, setDifficulty] = useState<DifficultyId>('legado');
  const setScreen = useGameStore((s) => s.setScreen);
  const startNewCampaign = useGameStore((s) => s.startNewCampaign);

  return (
    <div
      data-testid="new-campaign-screen"
      className="relative w-full h-full flex items-center justify-center p-6 overflow-hidden"
    >
      <img
        src="./assets/images/hero_command_room.jpg"
        alt="Sala de comando militar romana"
        className="absolute inset-0 w-full h-full object-cover opacity-40 blur-[2px]"
      />
      <div className="absolute inset-0 bg-warroom-950/72" />
      <div className="sun-dust-layer absolute inset-0" />

      <div className="relative z-10 w-full max-w-4xl surface-marble surface-bronze-frame roman-ornate-frame rounded-sm p-8 md:p-10 roman-scroll max-h-[92vh] overflow-y-auto">
        <div className="flex items-center justify-between mb-5 relative z-10">
          <div>
            <p className="font-display text-xs uppercase tracking-[0.22em] text-imperial-700 font-bold">
              264 a.C. • Primavera
            </p>
            <h1 className="font-display text-3xl font-bold text-warroom-950">
              {ptBR.menu.newCampaign}
            </h1>
          </div>
          <button
            type="button"
            data-testid="btn-back-to-menu"
            onClick={() => setScreen('menu')}
            className="btn-bronze px-4 py-2 text-xs uppercase rounded-sm"
          >
            {ptBR.menu.back}
          </button>
        </div>

        <div className="roman-divider mb-6 relative z-10" />

        <div className="grid grid-cols-1 md:grid-cols-12 gap-8 relative z-10">
          {/* Identidade da Facção */}
          <div className="md:col-span-5 flex flex-col gap-4">
            <div className="surface-parchment p-4 rounded-sm flex items-center gap-4">
              <PortraitImage
                src="./assets/images/portrait_commander_rome.jpg"
                alt="Comandante Romano"
                className="w-24 h-24 object-cover rounded-sm border-2 border-gold-600 shadow-md shrink-0"
              />
              <div>
                <h2 className="font-display text-lg font-bold text-imperial-800">
                  {ptBR.menu.factionTitle}
                </h2>
                <p className="text-sm text-bronze-900 leading-snug mt-1">
                  {ptBR.menu.factionDesc}
                </p>
              </div>
            </div>

            <div className="surface-parchment p-4 rounded-sm">
              <label
                htmlFor="commander-name-input"
                className="block font-display text-xs uppercase tracking-[0.14em] text-bronze-800 font-bold mb-2"
              >
                {ptBR.menu.commanderNameLabel}
              </label>
              <input
                id="commander-name-input"
                data-testid="input-commander-name"
                type="text"
                maxLength={40}
                value={commanderName}
                onChange={(e) => setCommanderName(e.target.value)}
                className="roman-input w-full px-3 py-2.5 rounded-sm font-serif text-base"
              />
            </div>

            <div className="surface-parchment p-4 rounded-sm">
              <div className="flex items-center gap-2 font-display text-xs uppercase font-bold text-imperial-800 mb-2">
                <LaurelIcon size={16} />
                {ptBR.menu.victorySummaryTitle}
              </div>
              <p className="text-sm text-warroom-900 leading-snug mb-1">
                {ptBR.menu.victorySummary}
              </p>
              <p className="text-sm text-imperial-800 font-semibold">
                {ptBR.menu.defeatSummary}
              </p>
            </div>
          </div>

          {/* Seleção de Dificuldade */}
          <div className="md:col-span-7 flex flex-col gap-4">
            <h3 className="font-display text-sm uppercase tracking-[0.14em] text-bronze-900 font-bold flex items-center gap-2">
              <ScutumIcon size={17} className="text-imperial-700" />
              {ptBR.menu.difficultyLabel}
            </h3>

            <div className="flex flex-col gap-3">
              {DIFFICULTIES.map((id) => {
                const def = DIFFICULTY_BY_ID[id];
                const active = difficulty === id;
                return (
                  <button
                    key={id}
                    type="button"
                    data-testid={`btn-difficulty-${id}`}
                    onClick={() => setDifficulty(id)}
                    className={`text-left p-4 rounded-sm border-2 flex items-center gap-3.5 ${
                      active
                        ? 'bg-imperial-900 text-ivory-100 border-gold-400 shadow-lg'
                        : 'surface-parchment text-warroom-950 border-bronze-600 hover:border-imperial-700'
                    }`}
                  >
                    <DifficultyMedallion id={id} active={active} />
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between gap-2 mb-0.5 flex-wrap">
                        <span className="font-display text-lg font-bold tracking-wider uppercase">
                          {def.label}
                        </span>
                        <span
                          className={`text-xs font-serif font-semibold ${
                            active ? 'text-gold-300' : 'text-bronze-700'
                          }`}
                        >
                          Tesouro: {def.startingTreasury} den. • Alimentos: {def.startingFood}
                        </span>
                      </div>
                      <p
                        className={`text-sm leading-snug ${
                          active ? 'text-marble-200' : 'text-bronze-900'
                        }`}
                      >
                        {def.description}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>

            <div className="mt-auto pt-4 flex justify-end">
              <button
                type="button"
                data-testid="btn-start-campaign"
                onClick={() => startNewCampaign(difficulty, commanderName)}
                className="btn-imperial px-8 py-4 rounded-sm text-base font-bold uppercase flex items-center gap-3"
              >
                <AquilaIcon size={22} />
                {ptBR.menu.startCampaign}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
