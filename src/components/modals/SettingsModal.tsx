import { ModalFrame } from './ModalFrame';
import { SoundIcon } from '@/components/icons/RomanIcons';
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
      onClose={() => setActiveModal('none')}
      maxWidthClass="max-w-xl"
    >
      <div className="flex flex-col gap-4">
        <div className="surface-parchment p-4 rounded-sm flex items-center justify-between">
          <div className="flex items-center gap-2 font-display text-sm font-bold text-warroom-950">
            <SoundIcon enabled={settings.soundEnabled} size={18} />
            {ptBR.settings.soundEnabled}
          </div>
          <button
            type="button"
            data-testid="btn-toggle-sound"
            onClick={() => void updateSettings({ soundEnabled: !settings.soundEnabled })}
            className={`px-4 py-1.5 text-xs font-display font-bold uppercase rounded-sm border ${
              settings.soundEnabled
                ? 'bg-olive-700 text-ivory-100 border-gold-400'
                : 'bg-bronze-800 text-marble-300 border-bronze-600'
            }`}
          >
            {settings.soundEnabled ? 'Ativo' : 'Silenciado'}
          </button>
        </div>

        <div className="surface-parchment p-4 rounded-sm">
          <div className="flex justify-between text-xs font-display uppercase font-bold text-warroom-950 mb-2">
            <span>{ptBR.settings.soundVolume}</span>
            <span>{Math.round(settings.soundVolume * 100)}%</span>
          </div>
          <input
            type="range"
            min={0}
            max={100}
            value={Math.round(settings.soundVolume * 100)}
            onChange={(e) => void updateSettings({ soundVolume: Number(e.target.value) / 100 })}
            className="w-full accent-imperial-700"
          />
        </div>

        <div className="surface-parchment p-4 rounded-sm flex items-center justify-between">
          <span className="font-display text-sm font-bold text-warroom-950">
            {ptBR.settings.atmosphereEnabled}
          </span>
          <button
            type="button"
            onClick={() => void updateSettings({ atmosphereEnabled: !settings.atmosphereEnabled })}
            className={`px-4 py-1.5 text-xs font-display font-bold uppercase rounded-sm border ${
              settings.atmosphereEnabled
                ? 'bg-olive-700 text-ivory-100 border-gold-400'
                : 'bg-bronze-800 text-marble-300 border-bronze-600'
            }`}
          >
            {settings.atmosphereEnabled ? 'Ativo' : 'Desativado'}
          </button>
        </div>

        <div className="surface-parchment p-4 rounded-sm flex items-center justify-between">
          <span className="font-display text-sm font-bold text-warroom-950">
            {ptBR.settings.defaultBattleSpeed}
          </span>
          <div className="flex gap-1.5">
            {([1, 2, 3] as const).map((sp) => (
              <button
                key={sp}
                type="button"
                onClick={() => void updateSettings({ defaultBattleSpeed: sp })}
                className={`px-3 py-1 text-xs font-display font-bold rounded-sm border ${
                  settings.defaultBattleSpeed === sp
                    ? 'bg-imperial-800 text-gold-300 border-gold-400'
                    : 'bg-ivory-100 text-bronze-900 border-bronze-500'
                }`}
              >
                {sp}x
              </button>
            ))}
          </div>
        </div>

        <div className="surface-parchment p-3.5 rounded-sm flex items-center justify-between text-xs text-bronze-900">
          <span className="font-display uppercase font-bold">{ptBR.settings.resolutionInfo}</span>
          <span className="font-bold">
            {typeof window !== 'undefined' ? `${window.innerWidth}×${window.innerHeight}` : '1920×1080'}
          </span>
        </div>
      </div>
    </ModalFrame>
  );
}
