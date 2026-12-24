import { ModalFrame } from './ModalFrame';
import { SoundIcon, TorchIcon, GladiusIcon } from '@/components/icons/RomanIcons';
import { ptBR } from '@/localization/pt-BR';
import { useGameStore } from '@/store/gameStore';

export function SettingsModal() {
  const settings = useGameStore((s) => s.settings);
  const updateSettings = useGameStore((s) => s.updateSettings);
  const setActiveModal = useGameStore((s) => s.setActiveModal);

  return (
    <ModalFrame
      testId="modal-settings"
      title={ptBR.settings.title}
      subtitle="Ajustes da sala de comando, áudio e atmosfera visual"
      onClose={() => setActiveModal('none')}
      maxWidthClass="max-w-xl"
    >
      <div className="flex flex-col gap-3.5">
        <div className="surface-parchment p-4 rounded-sm flex items-center justify-between gap-4">
          <div className="flex items-center gap-2.5 font-display text-sm font-bold text-warroom-950">
            <span className="w-8 h-8 rounded-full bg-warroom-900 border border-gold-500/70 text-gold-300 flex items-center justify-center shrink-0">
              <SoundIcon enabled={settings.soundEnabled} size={16} />
            </span>
            {ptBR.settings.soundEnabled}
          </div>
          <button
            type="button"
            data-testid="btn-toggle-sound"
            onClick={() => void updateSettings({ soundEnabled: !settings.soundEnabled })}
            className={`px-4 py-1.5 text-[11px] font-display font-bold uppercase rounded-sm border transition min-w-[104px] ${
              settings.soundEnabled
                ? 'bg-imperial-800 text-gold-300 border-gold-400 shadow-inner'
                : 'bg-warroom-900/90 text-marble-300 border-bronze-600'
            }`}
          >
            {settings.soundEnabled ? 'Ativo' : 'Silenciado'}
          </button>
        </div>

        <div className="surface-parchment p-4 rounded-sm">
          <div className="flex justify-between text-xs font-display uppercase font-bold text-warroom-950 mb-3">
            <span>{ptBR.settings.soundVolume}</span>
            <span className="px-2 py-0.5 bg-warroom-900 text-gold-300 rounded-sm border border-bronze-600">
              {Math.round(settings.soundVolume * 100)}%
            </span>
          </div>
          <input
            type="range"
            min={0}
            max={100}
            value={Math.round(settings.soundVolume * 100)}
            onChange={(e) => void updateSettings({ soundVolume: Number(e.target.value) / 100 })}
            className="roman-range"
          />
        </div>

        <div className="surface-parchment p-4 rounded-sm flex items-center justify-between gap-4">
          <div className="flex items-center gap-2.5 font-display text-sm font-bold text-warroom-950">
            <span className="w-8 h-8 rounded-full bg-warroom-900 border border-gold-500/70 text-gold-300 flex items-center justify-center shrink-0">
              <TorchIcon size={16} />
            </span>
            {ptBR.settings.atmosphereEnabled}
          </div>
          <button
            type="button"
            onClick={() => void updateSettings({ atmosphereEnabled: !settings.atmosphereEnabled })}
            className={`px-4 py-1.5 text-[11px] font-display font-bold uppercase rounded-sm border transition min-w-[104px] ${
              settings.atmosphereEnabled
                ? 'bg-imperial-800 text-gold-300 border-gold-400 shadow-inner'
                : 'bg-warroom-900/90 text-marble-300 border-bronze-600'
            }`}
          >
            {settings.atmosphereEnabled ? 'Ativo' : 'Desativado'}
          </button>
        </div>

        <div className="surface-parchment p-4 rounded-sm flex items-center justify-between gap-4">
          <div className="flex items-center gap-2.5 font-display text-sm font-bold text-warroom-950">
            <span className="w-8 h-8 rounded-full bg-warroom-900 border border-gold-500/70 text-gold-300 flex items-center justify-center shrink-0">
              <GladiusIcon size={16} />
            </span>
            {ptBR.settings.defaultBattleSpeed}
          </div>
          <div className="flex gap-1.5 bg-warroom-900 p-1 rounded-sm border border-bronze-600">
            {([1, 2, 3] as const).map((sp) => (
              <button
                key={sp}
                type="button"
                onClick={() => void updateSettings({ defaultBattleSpeed: sp })}
                className={`px-3 py-1 text-xs font-display font-bold rounded-xs transition ${
                  settings.defaultBattleSpeed === sp
                    ? 'bg-imperial-800 text-gold-300 border border-gold-400'
                    : 'text-marble-300 hover:text-ivory-100 border border-transparent'
                }`}
              >
                {sp}x
              </button>
            ))}
          </div>
        </div>

        <div className="bg-warroom-900/95 border border-bronze-600 p-3.5 rounded-sm flex items-center justify-between text-xs text-marble-200">
          <span className="font-display uppercase font-bold text-gold-400">
            {ptBR.settings.resolutionInfo}
          </span>
          <span className="font-serif text-sm font-bold text-ivory-100">
            {typeof window !== 'undefined' ? `${window.innerWidth}×${window.innerHeight}` : '1920×1080'}
          </span>
        </div>
      </div>
    </ModalFrame>
  );
}
