import { useState } from 'react';
import { BALANCE } from '@/core/dataRegistry';
import { ModalFrame } from './ModalFrame';
import { ptBR } from '@/localization/pt-BR';
import { useGameStore } from '@/store/gameStore';

export function SaveLoadModal() {
  const campaign = useGameStore((s) => s.campaign);
  const saves = useGameStore((s) => s.saves);
  const setActiveModal = useGameStore((s) => s.setActiveModal);
  const saveCurrentCampaign = useGameStore((s) => s.saveCurrentCampaign);
  const loadCampaignSlot = useGameStore((s) => s.loadCampaignSlot);
  const deleteCampaignSlot = useGameStore((s) => s.deleteCampaignSlot);

  const [saveName, setSaveName] = useState('');

  const handleSaveNew = () => {
    const label = saveName.trim() || `Roma — Turno ${campaign?.turn ?? 1}`;
    const slotId = `save_${Date.now()}`;
    void saveCurrentCampaign(slotId, label, false);
    setSaveName('');
  };

  return (
    <ModalFrame
      testId="modal-save-load"
      title={ptBR.saveLoad.title}
      subtitle={ptBR.saveLoad.subtitle}
      onClose={() => setActiveModal('none')}
      maxWidthClass="max-w-3xl"
    >
      {campaign && (
        <div className="surface-parchment p-4 rounded-sm mb-5 flex flex-col sm:flex-row gap-3">
          <input
            type="text"
            data-testid="input-save-name"
            placeholder={ptBR.saveLoad.saveNamePlaceholder}
            value={saveName}
            onChange={(e) => setSaveName(e.target.value)}
            className="flex-1 px-3 py-2 bg-ivory-100 border border-bronze-600 rounded-sm text-warroom-950 font-serif text-sm"
          />
          <button
            type="button"
            data-testid="btn-save-new"
            onClick={handleSaveNew}
            className="btn-imperial px-5 py-2 text-xs font-bold uppercase rounded-sm whitespace-nowrap"
          >
            {ptBR.saveLoad.saveNew}
          </button>
        </div>
      )}

      {saves.length === 0 ? (
        <p className="text-center py-8 text-bronze-800 italic">{ptBR.saveLoad.noSaves}</p>
      ) : (
        <div className="flex flex-col gap-2.5">
          {saves.map((slot) => (
            <div
              key={slot.id}
              data-testid={`save-slot-${slot.id}`}
              className="surface-parchment p-3.5 rounded-sm flex flex-wrap items-center justify-between gap-3"
            >
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-display text-sm font-bold text-warroom-950">
                    {slot.name}
                  </span>
                  {slot.isAutoSave && (
                    <span className="px-1.5 py-0.5 bg-bronze-800 text-gold-300 text-[10px] font-display uppercase rounded-sm">
                      {ptBR.saveLoad.autoSaveBadge}
                    </span>
                  )}
                </div>
                <div className="text-xs text-bronze-800 mt-0.5">
                  Turno {slot.turn} • {ptBR.seasons[slot.season]} {slot.yearBC} a.C. • {slot.territoriesOwned}/{BALANCE.victory.totalTerritories} províncias • {slot.treasury} den.
                </div>
              </div>
              <div className="flex gap-2">
                {campaign && !slot.isAutoSave && (
                  <button
                    type="button"
                    onClick={() => void saveCurrentCampaign(slot.id, slot.name, false)}
                    className="btn-bronze px-3 py-1.5 text-[11px] uppercase rounded-sm"
                  >
                    {ptBR.saveLoad.overwrite}
                  </button>
                )}
                <button
                  type="button"
                  data-testid={`btn-load-${slot.id}`}
                  onClick={() => void loadCampaignSlot(slot.id)}
                  className="btn-gold px-3.5 py-1.5 text-[11px] font-bold uppercase rounded-sm"
                >
                  {ptBR.saveLoad.load}
                </button>
                <button
                  type="button"
                  onClick={() => void deleteCampaignSlot(slot.id)}
                  className="btn-bronze px-3 py-1.5 text-[11px] uppercase rounded-sm hover:bg-imperial-800"
                >
                  {ptBR.saveLoad.delete}
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </ModalFrame>
  );
}
