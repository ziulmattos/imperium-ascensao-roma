import { useEffect } from 'react';
import { PhaserContainer } from '@/components/PhaserContainer';
import { MainMenuScreen } from '@/components/screens/MainMenuScreen';
import { NewCampaignScreen } from '@/components/screens/NewCampaignScreen';
import { HistoricalBattlesScreen } from '@/components/screens/HistoricalBattlesScreen';
import { PerformanceLabScreen } from '@/components/screens/PerformanceLabScreen';
import { EndGameScreen } from '@/components/screens/EndGameScreen';
import { TopCommandBar } from '@/components/hud/TopCommandBar';
import { TerritoryDrawer } from '@/components/hud/TerritoryDrawer';
import { ArmyPanel } from '@/components/hud/ArmyPanel';
import { MapTooltip } from '@/components/hud/MapTooltip';
import { ToastContainer } from '@/components/hud/ToastContainer';
import { FinanceModal } from '@/components/modals/FinanceModal';
import { MilitaryModal } from '@/components/modals/MilitaryModal';
import { DiplomacyModal } from '@/components/modals/DiplomacyModal';
import { PoliticsModal } from '@/components/modals/PoliticsModal';
import { TurnReportModal } from '@/components/modals/TurnReportModal';
import { EventModal } from '@/components/modals/EventModal';
import { SaveLoadModal } from '@/components/modals/SaveLoadModal';
import { SettingsModal } from '@/components/modals/SettingsModal';
import { WarConfirmModal } from '@/components/modals/WarConfirmModal';
import { BattleHUD } from '@/components/battle/BattleHUD';
import { BattleReportModal } from '@/components/battle/BattleReportModal';
import { useGameStore } from '@/store/gameStore';

export function App() {
  const screen = useGameStore((s) => s.screen);
  const activeModal = useGameStore((s) => s.activeModal);
  const battleInstanceSeq = useGameStore((s) => s.battleInstanceSeq);
  const initApp = useGameStore((s) => s.initApp);
  const issueCameraCommand = useGameStore((s) => s.issueCameraCommand);

  useEffect(() => {
    void initApp();
  }, [initApp]);

  return (
    <main className="relative w-screen h-screen overflow-hidden bg-warroom-950 select-none">
      {screen === 'menu' && <MainMenuScreen />}
      {screen === 'new_campaign' && <NewCampaignScreen />}
      {screen === 'historical_battles' && <HistoricalBattlesScreen />}
      {screen === 'endgame' && <EndGameScreen />}

      {(screen === 'campaign' || screen === 'battle' || screen === 'perf_lab') && (
        <PhaserContainer mode={screen} battleSeq={battleInstanceSeq} />
      )}

      {screen === 'campaign' && (
        <>
          <TopCommandBar />
          <TerritoryDrawer />
          <ArmyPanel />
          <MapTooltip />

          {/* Controles compactos de zoom no canto superior direito */}
          <div className="fixed right-4 top-20 z-20 flex flex-col gap-1.5">
            <button
              type="button"
              data-testid="btn-zoom-in"
              onClick={() => issueCameraCommand('zoom_in')}
              className="btn-bronze w-9 h-9 rounded-sm font-display text-lg font-bold flex items-center justify-center"
              aria-label="Aproximar mapa"
            >
              +
            </button>
            <button
              type="button"
              data-testid="btn-zoom-out"
              onClick={() => issueCameraCommand('zoom_out')}
              className="btn-bronze w-9 h-9 rounded-sm font-display text-lg font-bold flex items-center justify-center"
              aria-label="Afastar mapa"
            >
              −
            </button>
          </div>
        </>
      )}

      {screen === 'battle' && <BattleHUD />}
      {screen === 'perf_lab' && <PerformanceLabScreen />}

      {/* Modais globais */}
      {activeModal === 'finance' && <FinanceModal />}
      {activeModal === 'military' && <MilitaryModal />}
      {activeModal === 'diplomacy' && <DiplomacyModal />}
      {activeModal === 'politics' && <PoliticsModal />}
      {activeModal === 'turn_report' && <TurnReportModal />}
      {activeModal === 'event' && <EventModal />}
      {activeModal === 'save_load' && <SaveLoadModal />}
      {activeModal === 'settings' && <SettingsModal />}
      {activeModal === 'battle_report' && <BattleReportModal />}
      <WarConfirmModal />

      <ToastContainer />
    </main>
  );
}

export default App;
