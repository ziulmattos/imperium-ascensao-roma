import {
  AquilaIcon,
  ClepsydraIcon,
  GladiusIcon,
  LaurelIcon,
  SaveIcon,
  SettingsIcon,
} from '@/components/icons/RomanIcons';
import { getAppVersion } from '@/core/appVersion';
import { getHistoricalCompletionSummary } from '@/historical/historicalBattleEngine';
import { ptBR } from '@/localization/pt-BR';
import { useGameStore } from '@/store/gameStore';

export function MainMenuScreen() {
  const saves = useGameStore((s) => s.saves);
  const historicalProgress = useGameStore((s) => s.historicalProgress);
  const setScreen = useGameStore((s) => s.setScreen);
  const setActiveModal = useGameStore((s) => s.setActiveModal);
  const loadCampaignSlot = useGameStore((s) => s.loadCampaignSlot);

  const latestSave = saves[0] ?? null;
  const histSummary = getHistoricalCompletionSummary(historicalProgress);

  return (
    <div
      data-testid="main-menu-screen"
      className="relative w-full h-full flex items-center justify-start overflow-hidden"
    >
      <img
        src="./assets/images/hero_command_room.jpg"
        alt="Sala de comando militar romana ao pôr do sol"
        className="absolute inset-0 w-full h-full object-cover object-center scale-[1.01]"
      />
      <div
        className="absolute inset-0"
        style={{
          background:
            'linear-gradient(96deg, rgba(16,10,6,0.92) 0%, rgba(22,14,9,0.72) 38%, rgba(20,14,9,0.16) 76%, rgba(14,9,5,0.42) 100%)',
        }}
      />
      <div className="sun-dust-layer absolute inset-0" />

      <div className="relative z-10 max-w-xl w-full max-h-[94vh] overflow-y-auto roman-scroll ml-8 md:ml-16 xl:ml-24 p-6 md:p-8 surface-warroom surface-bronze-frame roman-ornate-frame rounded-sm">
        <div className="flex items-center gap-4 mb-3.5 relative z-10">
          <div className="w-14 h-14 wax-seal rounded-full flex items-center justify-center text-gold-300 shrink-0">
            <AquilaIcon size={32} />
          </div>
          <div>
            <p className="font-display text-xs uppercase tracking-[0.28em] text-gold-400">
              Senatus Populusque Romanus
            </p>
            <h1 className="font-display text-4xl md:text-5xl font-black text-ivory-100 leading-none tracking-[0.12em]">
              {ptBR.app.title}
            </h1>
          </div>
        </div>

        <h2 className="font-display text-lg md:text-xl text-gold-300 tracking-[0.18em] uppercase mb-2 relative z-10">
          {ptBR.app.subtitle}
        </h2>
        <div className="roman-divider mb-3.5 relative z-10" />
        <p className="text-base md:text-lg text-marble-200/95 leading-relaxed mb-5 relative z-10">
          {ptBR.app.tagline}. Comande províncias, gerencie tributos, negocie com potências rivais e lidere suas legiões em batalhas táticas em tempo real.
        </p>

        <div className="flex flex-col gap-2 relative z-10">
          {latestSave && (
            <button
              type="button"
              data-testid="btn-continue-campaign"
              onClick={() => void loadCampaignSlot(latestSave.id)}
              className="btn-gold w-full py-2.5 px-6 rounded-sm text-sm md:text-base font-bold uppercase flex items-center justify-between"
            >
              <span className="flex items-center gap-3">
                <LaurelIcon size={20} />
                {ptBR.menu.continueCampaign}
              </span>
              <span className="font-serif text-xs normal-case tracking-normal opacity-80">
                Turno {latestSave.turn} — {latestSave.yearBC} a.C.
              </span>
            </button>
          )}

          <button
            type="button"
            data-testid="btn-new-campaign"
            onClick={() => setScreen('new_campaign')}
            className="btn-imperial w-full py-2.5 px-6 rounded-sm text-sm md:text-base font-bold uppercase flex items-center gap-3"
          >
            <AquilaIcon size={20} />
            {ptBR.menu.newCampaign}
          </button>

          <button
            type="button"
            data-testid="btn-historical-battles"
            onClick={() => setScreen('historical_battles')}
            className="btn-bronze w-full py-2.5 px-6 rounded-sm text-sm md:text-base font-bold uppercase border-gold-500/70 text-gold-200 hover:bg-imperial-900 flex items-center justify-between"
          >
            <span className="flex items-center gap-3">
              <GladiusIcon size={19} />
              {ptBR.menu.historicalBattles}
            </span>
            <span className="font-serif text-xs normal-case tracking-normal px-2 py-0.5 rounded-sm bg-warroom-950/70 border border-gold-500/50 text-gold-300">
              {histSummary.completed}/{histSummary.total}
            </span>
          </button>

          <button
            type="button"
            data-testid="btn-perf-lab"
            onClick={() => setScreen('perf_lab')}
            className="btn-bronze w-full py-2.5 px-6 rounded-sm text-sm font-semibold uppercase flex items-center gap-3"
          >
            <ClepsydraIcon size={18} />
            {ptBR.menu.perfLab}
          </button>

          <button
            type="button"
            data-testid="btn-load-campaign"
            onClick={() => setActiveModal('save_load')}
            className="btn-bronze w-full py-2 px-6 rounded-sm text-sm font-semibold uppercase flex items-center gap-3"
          >
            <SaveIcon size={18} />
            {ptBR.menu.loadCampaign}
          </button>

          <button
            type="button"
            data-testid="btn-menu-settings"
            onClick={() => setActiveModal('settings')}
            className="btn-bronze w-full py-2 px-6 rounded-sm text-sm font-semibold uppercase flex items-center gap-3"
          >
            <SettingsIcon size={18} />
            {ptBR.menu.settings}
          </button>
        </div>

        <div className="mt-5 pt-3 border-t border-bronze-700/60 flex items-center justify-between text-xs text-marble-300 relative z-10">
          <span data-testid="app-version-label">
            {ptBR.app.version} • v{getAppVersion()}
          </span>
          <span>Full HD • Ultrawide 21:9 • 4K UHD</span>
        </div>
      </div>
    </div>
  );
}
